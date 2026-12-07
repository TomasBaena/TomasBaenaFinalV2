import { defineMiddleware } from "astro:middleware";
import { isOwner } from "./lib/auth/session";

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.url.pathname.startsWith("/admin")) {
    if (!(await isOwner(context.cookies))) {
      return context.redirect("/login");
    }
  }
  return next();
});
