import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://0d18b7a6b4deb8c7f6d30663eb523f93@o4512644899209216.ingest.us.sentry.io/4512651131486208",
  environment: process.env.NODE_ENV,
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      maskAllInputs: true,
      blockAllMedia: true,
    }),
  ],
  replaysSessionSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.05,
  replaysOnErrorSampleRate: 1,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
