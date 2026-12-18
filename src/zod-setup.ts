import { z } from 'zod';

/**
 * Zod speeds itself up with generated code, which our content security policy forbids.
 * Must be imported before any schema, so it is the first import in main.tsx.
 */
z.config({ jitless: true });
