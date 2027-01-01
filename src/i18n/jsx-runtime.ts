/**
 * Stands in for `react/jsx-runtime` (see `jsxImportSource` in vite.config.ts):
 * every element the pages draw passes through here, which is where its text is
 * put into the chosen language.
 */
import * as ReactRuntime from 'react/jsx-runtime'
import { drawText } from './drawText'

type Jsx = typeof ReactRuntime.jsx

export const Fragment = ReactRuntime.Fragment
export const jsx: Jsx = (type, props, key) =>
  ReactRuntime.jsx(type, drawText(type, props as Record<string, unknown>, false), key)
export const jsxs: Jsx = (type, props, key) =>
  ReactRuntime.jsxs(type, drawText(type, props as Record<string, unknown>, true), key)
