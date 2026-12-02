export {};

declare global {
  interface Window {
    minilytics?: ((
      cmd: 'goal' | 'identify' | 'pageview',
      a?: string | Record<string, unknown>,
      b?: Record<string, unknown>
    ) => void) & {
      attribution?: () => { ml_visitor_id?: string; ml_session_id?: string };
    };
  }
}
