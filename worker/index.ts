import handler from "vinext/server/app-router-entry";
import { setEnv, type OctoberEnv } from "../lib/october/env";

type Env = Parameters<typeof handler.fetch>[1] & OctoberEnv;
type Context = Parameters<typeof handler.fetch>[2];

const site = {
  fetch(request: Request, env: Env, context: Context) {
    setEnv(env);
    return handler.fetch(request, env, context);
  },
};

export default site;
