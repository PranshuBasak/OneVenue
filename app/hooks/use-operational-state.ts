"use client";

import { useEffect, useReducer, useState } from "react";
import { stadiumReducer } from "@/lib/engine";
import { createInitialState } from "@/lib/mock-data";
import {
  loadOperationalState,
  saveOperationalState,
} from "@/lib/storage";
import type { OperationalState, StadiumAction } from "@/lib/types";

type LocalStateAction =
  | StadiumAction
  | { type: "HYDRATE"; state: OperationalState };

function localStateReducer(
  state: OperationalState,
  action: LocalStateAction,
): OperationalState {
  if (action.type === "HYDRATE") return action.state;
  return stadiumReducer(state, action);
}

export function useOperationalState() {
  const [state, localDispatch] = useReducer(
    localStateReducer,
    undefined,
    createInitialState,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    loadOperationalState()
      .then((stored) => {
        if (stored) localDispatch({ type: "HYDRATE", state: stored });
      })
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (hydrated) saveOperationalState(state).catch(() => undefined);
  }, [hydrated, state]);

  return {
    dispatch: (action: StadiumAction) => localDispatch(action),
    replaceState: (next: OperationalState) =>
      localDispatch({ type: "HYDRATE", state: next }),
    state,
  };
}
