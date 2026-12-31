// @types/d3 is not installed; this treats d3 as untyped.
declare module 'd3' {
  const d3: any
  namespace d3 {
    type Selection<A = any, B = any, C = any, D = any> = any
    type GeoPermissibleObjects = any
  }
  export = d3
}
