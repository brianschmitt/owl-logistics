import "@twilio-labs/serverless-runtime-types";

type Callback = (err: null, response: any) => void;

export function jsonResponse(callback: Callback, statusCode: number, body: any): void {
  const response = new Twilio.Response();
  response.setStatusCode(statusCode);
  response.appendHeader("Content-Type", "application/json");
  response.appendHeader("Access-Control-Allow-Origin", "*");
  response.appendHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.appendHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setBody(body);
  callback(null, response);
}

export function corsPreflightResponse(callback: Callback): void {
  const response = new Twilio.Response();
  response.appendHeader("Content-Type", "application/json");
  response.appendHeader("Access-Control-Allow-Origin", "*");
  response.appendHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  response.appendHeader("Access-Control-Allow-Headers", "Content-Type");
  callback(null, response);
}
