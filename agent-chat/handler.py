import base64
import binascii
import json
import os
import time
from functools import lru_cache
from uuid import UUID

import boto3
from botocore.exceptions import ClientError
from google.genai import types
from strands import Agent
from strands.models.gemini import GeminiModel

from clock_tool import consultar_hora_brasil

MAX_TURNS = 8
HISTORY_TTL = 24 * 60 * 60
SYSTEM_PROMPT = """Você é o assistente do SIGTE Alexandria. Responda em português brasileiro.
Use as mensagens anteriores da conversa quando forem relevantes. Para cada pergunta sobre
as horas atuais, consulte consultar_hora_brasil novamente, mesmo se já houver um horário no
histórico. Use o horário de Brasília por padrão e informe o fuso na resposta. Se a ferramenta
falhar, diga que não conseguiu confirmar a hora atual. Nunca estime nem reutilize um horário antigo.
Para informações pessoais, use somente o que a pessoa informou nesta conversa."""


@lru_cache(maxsize=1)
def table():
    return boto3.resource("dynamodb").Table(os.environ["CHAT_HISTORY_TABLE"])


@lru_cache(maxsize=1)
def secrets():
    return boto3.client("secretsmanager")


@lru_cache(maxsize=1)
def gemini_key(window):
    # The cache key changes every five minutes, so secret rotation takes effect on warm Lambdas.
    result = secrets().get_secret_value(SecretId=os.environ["GEMINI_SECRET_ARN"])
    key = result["SecretString"].strip()
    if not key:
        raise ValueError("Empty Gemini secret")
    return key


def make_agent(messages):
    model = GeminiModel(
        model_id=os.environ["GEMINI_MODEL"],
        client_args={"api_key": gemini_key(int(time.time()) // 300),
                     "http_options": types.HttpOptions(
                         timeout=10_000, retry_options=types.HttpRetryOptions(attempts=1))},
        params={"max_output_tokens": 1024},
    )
    return Agent(model=model, system_prompt=SYSTEM_PROMPT, messages=messages,
                 tools=[consultar_hora_brasil], callback_handler=None)


def reply(status, body, origin):
    headers = {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
               "Vary": "Origin"}
    if origin and origin in os.environ["FRONTEND_ORIGINS"].split(","):
        headers.update({"Access-Control-Allow-Origin": origin,
                        "Access-Control-Allow-Methods": "POST, OPTIONS",
                        "Access-Control-Allow-Headers": "Authorization, Content-Type",
                        "Access-Control-Max-Age": "300"})
    return {"statusCode": status, "headers": headers,
            "body": json.dumps(body, ensure_ascii=False) if body is not None else ""}


def read_input(event):
    raw = event.get("body") or ""
    if not isinstance(raw, str) or len(raw.encode()) > 32_000:
        raise ValueError("Invalid body")
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw, validate=True)
    data = json.loads(raw)
    if not isinstance(data, dict):
        raise ValueError("Invalid body")
    question, session = data.get("question"), data.get("conversationId")
    if not isinstance(question, str) or not isinstance(session, str) or len(session) != 36:
        raise ValueError("Invalid input")
    question = question.strip()
    if not 1 <= len(question) <= 2_000:
        raise ValueError("Invalid question")
    return question, str(UUID(session))


def message(role, text):
    return {"role": role, "content": [{"text": text}]}


def handler(event, context):
    headers = event.get("headers") or {}
    origin = next((value for name, value in headers.items() if name.lower() == "origin"), None)
    if event.get("httpMethod") == "OPTIONS":
        return reply(204, None, origin)

    request_context = event.get("requestContext") or {}
    request_id = request_context.get("requestId")
    claims = (request_context.get("authorizer") or {}).get("claims") or {}
    sub = claims.get("sub")
    if not sub or claims.get("client_id") != os.environ["CLIENT_ID"] or claims.get("token_use") != "access":
        return reply(401, {"message": "Entre novamente para usar o chat."}, origin)

    try:
        question, session = read_input(event)
    except (ValueError, binascii.Error):
        return reply(400, {"message": "Envie uma pergunta com até 2.000 caracteres e uma sessão válida."}, origin)

    try:
        key = {"sessionKey": f"{sub}#{session}"}
        history = table().get_item(Key=key, ConsistentRead=True).get("Item") or {}
        version = history.get("version", 0)
        messages = history["messages"] if history.get("expiresAt", 0) > int(time.time()) else []
        agent = make_agent(list(messages))
        result = agent(question)
        text = str(result).strip()[:6_000]
        if not text:
            return reply(502, {"message": "O assistente não retornou uma resposta. Tente novamente."}, origin)

        # Store only the visible conversation. Tool calls and their transient results stay in the turn.
        updated = (messages + [message("user", question), message("assistant", text)])[-2 * MAX_TURNS:]
        condition = {"ConditionExpression": "attribute_not_exists(#v)",
                     "ExpressionAttributeNames": {"#v": "version"}}
        if version:
            condition.update(ConditionExpression="#v = :old", ExpressionAttributeValues={":old": version})
        table().put_item(Item={**key, "messages": updated, "version": version + 1,
                               "expiresAt": int(time.time()) + HISTORY_TTL}, **condition)
        print(json.dumps({"requestId": request_id, "result": "ok"}))
        return reply(200, {"text": text, "requestId": request_id}, origin)
    except Exception as error:
        code = error.response["Error"]["Code"] if isinstance(error, ClientError) else type(error).__name__
        print(json.dumps({"requestId": request_id, "result": "error", "code": code}))
        if code == "ConditionalCheckFailedException":
            return reply(409, {"message": "Outra mensagem foi processada nesta conversa. Envie a pergunta novamente."}, origin)
        return reply(502, {"message": "O assistente está temporariamente indisponível. Tente novamente."}, origin)
