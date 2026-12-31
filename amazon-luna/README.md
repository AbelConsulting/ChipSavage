# Amazon Luna build

This folder contains the Amazon Luna-targeted web export and phone companion
controller. The TV runs the game; a phone opens `controller.html` and sends
controls through an AWS API Gateway WebSocket relay. The controller uses a
wide three-column layout in phone landscape and retains a stacked portrait
layout.

## Build

From the repository root, run:

```powershell
npm run build:luna
```

The standalone static export is written to `amazon-luna/build/`. Its generated
directory is ignored by Git; rebuild it after source changes. The controller
requires the AWS relay described in `aws/template.yaml`.

## Deploy the AWS relay

Install the AWS SAM CLI and configure AWS credentials with permission to deploy
API Gateway WebSocket APIs, Lambda, and DynamoDB. AWS resource usage may incur
charges in your account. From the repository root, run:

```powershell
sam build --template-file amazon-luna/aws/template.yaml
sam deploy --guided --template-file .aws-sam/build/template.yaml
```

Copy the `WebSocketUrl` stack output, then build the static site with that
endpoint configured:

```powershell
$env:LUNA_CONTROLLER_WS_URL = 'wss://your-api-id.execute-api.your-region.amazonaws.com/prod'
npm run build:luna
Remove-Item Env:LUNA_CONTROLLER_WS_URL
```

Publish `amazon-luna/build/` over HTTPS. Both the TV and phone need to open the
same published site origin. Use the TV's **Phone controller** button to create
an eight-character pairing code, then enter that code on the phone.

## Controller baseline

The existing browser game supports the standard Gamepad API mapping. Its
controller mapping and input-release behavior are covered by
`scripts/test-gamepad-controls.js`; the companion relay behavior is covered by
`npm run test:luna-controller`.

```powershell
node --test scripts/test-gamepad-controls.js
```

This export is a starting point, not an Amazon Luna submission or certification.
Confirm current Amazon developer onboarding, technical, and certification
requirements before distribution:
[Cloud Gaming Certification Criteria](https://developer.amazon.com/docs/app-testing/cloud-gaming-certification-criteria).
