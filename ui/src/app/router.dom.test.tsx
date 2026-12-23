import { describe, expect, it } from 'vitest';
import { router } from './router';

interface RouteNode {
  readonly path?: string;
  readonly index?: boolean;
  readonly children?: readonly RouteNode[];
}

/** Every route's path, in declaration order, across the nested shell tree. */
function routePaths(nodes: readonly RouteNode[]): string[] {
  const paths: string[] = [];
  for (const node of nodes) {
    if (node.path) paths.push(node.path);
    if (node.children) paths.push(...routePaths(node.children));
  }
  return paths;
}

/** The first route in the tree with this path, wherever the layouts nest it. */
function findRoute(nodes: readonly RouteNode[], path: string): RouteNode | undefined {
  for (const node of nodes) {
    if (node.path === path) return node;
    const nested = node.children ? findRoute(node.children, path) : undefined;
    if (nested) return nested;
  }
  return undefined;
}

/**
 * FR-49's route set, asserted against the router's own tree: the route table is
 * what a deep link lands on, and a missing path is a 404 the shell test would
 * only catch if it visited every item.
 */
describe('the Notifications routes', () => {
  const tree = router.routes as unknown as readonly RouteNode[];
  const paths = routePaths(tree);

  it('registers the redirect, the landing, the editor pair, the deliveries page and the two placeholders', () => {
    expect(paths).toEqual(
      expect.arrayContaining([
        'notifications',
        'notifications/templates',
        'notifications/templates/new',
        'notifications/templates/:id',
        'notifications/deliveries',
        'notifications/plans',
        'notifications/mutes-blocks',
        'notifications/mutes-blocks/:memberNo',
        'notifications/reasons',
      ]),
    );
  });

  it('registers the Admin-owned Defaults page the sub-nav hands off to', () => {
    expect(paths).toContain('admin/defaults');
  });

  it('registers the Admin USSD menu landing', () => {
    expect(paths).toContain('admin/ussd-menu');
  });

  it('redirects /notifications to the landing', () => {
    const notifications = findRoute(tree, 'notifications');
    expect(notifications).toBeDefined();

    const element = (notifications as unknown as { element?: { props?: { to?: string } } }).element;
    expect(element?.props?.to).toBe('/notifications/templates');
  });
});
