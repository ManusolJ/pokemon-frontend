/** Vite's `?raw` imports: the file's contents as a string. Used by tests to read `public/_headers`. */
declare module '*?raw' {
  const content: string;
  export default content;
}
