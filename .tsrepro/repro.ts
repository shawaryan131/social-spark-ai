import type * as React from "react";
type ErrorComponentProps = { error: Error; reset: () => void };
interface DefaultRouteTypes<TProps> {
  component: ((props: TProps) => any) | React.LazyExoticComponent<(props: TProps) => any>;
}
interface RouteTypes<TProps> extends DefaultRouteTypes<TProps> {}
type AsyncRouteComponent<TProps> = RouteTypes<TProps>["component"] & {
  preload?: () => Promise<void> | undefined;
};
type ErrorRouteComponent = AsyncRouteComponent<ErrorComponentProps>;
function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  return null;
}
const opts: { errorComponent?: false | null | undefined | ErrorRouteComponent } = {
  errorComponent: ErrorComponent,
};
console.log(opts);
