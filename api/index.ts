import { app, initDb } from "../server";

export default async function handler(req: any, res: any) {
  await initDb();
  return app(req, res);
}
