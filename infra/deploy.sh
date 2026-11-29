#!/usr/bin/env bash
set -euo pipefail
export AWS_PAGER=''
REGION=us-east-1
EXPECTED_ACCOUNT=259689052162
STACK=sigte-alexandria-chat
: "${FRONTEND_URL:?Set the approved HTTPS frontend URL, with trailing slash}"
: "${GEMINI_MODEL:?Set an available Gemini model}"
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
test "$ACCOUNT" = "$EXPECTED_ACCOUNT" || { echo 'Unexpected AWS account'; exit 1; }
BUCKET="sigte-chat-artifacts-${ACCOUNT}-${REGION}"
if ! aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  aws s3api create-bucket --bucket "$BUCKET" --region "$REGION" >/dev/null
  aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
fi
CODE_KEY="backend/$(sha256sum backend.zip | cut -d' ' -f1).zip"
aws s3 cp backend.zip "s3://${BUCKET}/${CODE_KEY}" --only-show-errors
aws cloudformation deploy --region "$REGION" --stack-name "$STACK" --template-file template.yaml --no-fail-on-empty-changeset --parameter-overrides "FrontendUrl=$FRONTEND_URL" "CodeBucket=$BUCKET" "CodeKey=$CODE_KEY" "GeminiModel=$GEMINI_MODEL" "CognitoDomainPrefix=sigte-${ACCOUNT}" "ExecutionRoleArn=arn:aws:iam::${ACCOUNT}:role/LabRole"
aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query 'Stacks[0].Outputs' --output json > stack-outputs.json
cat stack-outputs.json
