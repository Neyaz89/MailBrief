# TypeScript Typecheck Report

- Command run: `pnpm run typecheck` (tsc)
- TypeScript version: 5.9.2
- Result: 0 errors
- Date: Updated during this session

## Summary
Type checking was executed across the entire repository. The codebase currently passes with zero TypeScript errors.

## Fixes applied in this session

1) Invalid TooltipContent prop in Sidebar
- File: `client/components/ui/sidebar.tsx`
- Before:
  ```tsx
  <TooltipContent
    side="right"
    align="center"
    hidden={state !== "collapsed" || isMobile}
    {...tooltip}
  />
  ```
- After:
  ```tsx
  <TooltipContent
    side="right"
    hidden={state !== "collapsed" || isMobile}
    {...tooltip}
  />
  ```
- Reason: The local `TooltipContent` component only supports props `{ side?: "top" | "bottom" | "left" | "right"; sideOffset?: number }` plus standard div attributes. The `align` prop was not defined and caused `TS2322`.

## Notes
- The repository uses a custom tooltip implementation at `client/components/ui/tooltip.tsx`. It does not support an `align` prop. Use `side` and optional `sideOffset`.
- If new UI kit components are introduced, ensure their prop types align with the local implementation or update the types accordingly.

## How to re-run locally
- `pnpm run typecheck`

If any new errors appear in the future, append them to this report with the file path, error code, a short cause analysis, and the applied fix.
