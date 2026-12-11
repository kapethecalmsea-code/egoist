'use client';
import { useEffect } from 'react';

/** After a confirmed payment: empty the saved bag (and the free-tee code if it was used). */
export default function ClearBag({ usedCode }: { usedCode: boolean }) {
  useEffect(() => {
    try {
      localStorage.removeItem('egoist-bag');
      if (usedCode) localStorage.removeItem('egoist-code');
    } catch {}
  }, [usedCode]);
  return null;
}
