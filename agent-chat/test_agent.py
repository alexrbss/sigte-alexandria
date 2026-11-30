import json
import os
import unittest
from unittest.mock import Mock, patch
from uuid import uuid4

import clock_tool
import handler


class ChatTest(unittest.TestCase):
    origin = "https://sigte.example"

    def setUp(self):
        self.session = str(uuid4())
        env = patch.dict(os.environ, {"CLIENT_ID": "test-client", "FRONTEND_ORIGINS": self.origin})
        env.start()
        self.addCleanup(env.stop)

    def event(self, question, sub="user-a", token_use="access"):
        return {
            "headers": {"Origin": self.origin},
            "httpMethod": "POST",
            "requestContext": {"requestId": "test", "authorizer": {"claims": {
                "sub": sub, "client_id": "test-client", "token_use": token_use}}},
            "body": json.dumps({"question": question, "conversationId": self.session}),
        }

    def test_restores_conversation_and_scopes_storage_to_verified_user(self):
        items = {}
        table = Mock()
        table.get_item.side_effect = lambda Key, **_: {"Item": items.get(Key["sessionKey"])}
        table.put_item.side_effect = lambda Item, **_: items.update({Item["sessionKey"]: Item})
        with patch.object(handler, "table", return_value=table), patch.object(handler, "make_agent") as agent:
            agent.return_value.return_value = "Olá, Rubens"
            first = handler.handler(self.event("Eu sou Rubens"), None)
            self.assertEqual(first["statusCode"], 200)
            self.assertEqual(first["headers"]["Access-Control-Allow-Origin"], self.origin)

            second = handler.handler(self.event("Qual é meu nome?"), None)
            self.assertEqual(second["statusCode"], 200)
            agent.assert_called_with([handler.message("user", "Eu sou Rubens"),
                                      handler.message("assistant", "Olá, Rubens")])

            handler.handler(self.event("Qual é meu nome?", sub="user-b"), None)
            agent.assert_called_with([])
            self.assertEqual(len(items), 2)

    def test_rejects_id_tokens_and_blank_questions_before_accessing_history(self):
        with patch.object(handler, "table") as table:
            self.assertEqual(handler.handler(self.event("Oi", token_use="id"), None)["statusCode"], 401)
            self.assertEqual(handler.handler(self.event("  "), None)["statusCode"], 400)
            table.assert_not_called()


class ClockTest(unittest.TestCase):
    def test_returns_time_and_date_in_requested_time_zone(self):
        with patch.object(clock_tool, "urlopen") as request, patch.object(clock_tool.time, "time", return_value=1795996800):
            request.return_value.__enter__.return_value.read.return_value = b"00:00:00#1795996800000\n"
            result = clock_tool.consultar_hora_brasil(fuso="America/Fortaleza")
        self.assertEqual(result["hora"], "21:00:00")
        self.assertEqual(result["data"], "29/11/2026")
        self.assertEqual(result["offset"], "UTC-03:00")

    def test_rejects_stale_time_provider_response(self):
        with patch.object(clock_tool, "urlopen") as request, patch.object(clock_tool.time, "time", return_value=1795997000):
            request.return_value.__enter__.return_value.read.return_value = b"00:00:00#1795996800000\n"
            self.assertEqual(clock_tool.consultar_hora_brasil()["status"], "indisponivel")
