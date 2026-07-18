/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState } from "react";

export const useMutation = <T extends (...args: any[]) => Promise<any>>(
  callback: T,
) => {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = async (
    ...args: Parameters<T>
  ): Promise<Awaited<ReturnType<T>>> => {
    setIsLoading(true);
    try {
      return await callback(...args);
    } finally {
      setIsLoading(false);
    }
  };
  return { mutate, isLoading };
};
