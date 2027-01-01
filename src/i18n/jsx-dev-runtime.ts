/** The development twin of `jsx-runtime.ts`, used by `npm run dev`. */
import * as ReactRuntime from 'react/jsx-dev-runtime'
import { drawText } from './drawText'

type JsxDev = (
  type: unknown,
  props: Record<string, unknown>,
  key: unknown,
  fixedChildren: boolean,
  source?: unknown,
  self?: unknown,
) => unknown

const jsxDevOriginal = (ReactRuntime as unknown as { jsxDEV: JsxDev }).jsxDEV

export const Fragment = (ReactRuntime as unknown as { Fragment: unknown }).Fragment
export const jsxDEV: JsxDev = (type, props, key, fixedChildren, source, self) =>
  jsxDevOriginal(type, drawText(type, props, fixedChildren), key, fixedChildren, source, self)
