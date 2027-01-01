// Keep even the storage read out of the production graph.
function readFlags() {
  try {
    return (
      JSON.parse(sessionStorage.getItem("portfolio:disabled") ?? "{}") ?? {}
    );
  } catch {
    return {};
  }
}

export const diagnostics = import.meta.env.DEV
  ? {
      disabled: readFlags() as Partial<
        Record<"webgl" | "h1" | "images", boolean>
      >,
      activeImages: 0,
      frames: 0,
      width: 0,
      height: 0,
      calls: 0,
      textures: 0,
      decodeMs: 0,
      firstDraw: 0,
      heroStart: 0,
      heroEnd: 0,
    }
  : null!;
