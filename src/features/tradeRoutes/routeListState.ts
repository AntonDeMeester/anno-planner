export type RouteSortKey = "from" | "to" | "item";

export type RouteFilters = {
  from: string;
  to: string;
  item: string;
};

export const ALL_ROUTE_FILTER = "All";
