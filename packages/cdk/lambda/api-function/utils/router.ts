import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { error } from './response';

type Handler = (
  event: APIGatewayProxyEvent,
  matches?: string[]
) => Promise<APIGatewayProxyResult>;

interface Route {
  method: string;
  pattern: RegExp;
  handler: Handler;
}

export class Router {
  private routes: Route[] = [];

  private addRoute(method: string, path: string, handler: Handler) {
    // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
    const pattern = new RegExp(`^${path}$`);
    this.routes.push({ method, pattern, handler });
  }

  get(path: string, handler: Handler) {
    this.addRoute('GET', path, handler);
  }

  post(path: string, handler: Handler) {
    this.addRoute('POST', path, handler);
  }

  put(path: string, handler: Handler) {
    this.addRoute('PUT', path, handler);
  }

  delete(path: string, handler: Handler) {
    this.addRoute('DELETE', path, handler);
  }

  async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
      const method = event.httpMethod;
      let path = event.path;

      // Remove /api prefix if present
      if (path.startsWith('/api/')) {
        path = path.substring(4);
      } else if (path === '/api') {
        path = '/';
      }

      for (const route of this.routes) {
        if (route.method === method) {
          const matches = path.match(route.pattern);
          if (matches) {
            return route.handler(event, matches.slice(1));
          }
        }
      }

      return error('Not found', 404);
    } catch (err) {
      console.error('Router error:', err);
      return error('Internal server error', 500);
    }
  }
}
