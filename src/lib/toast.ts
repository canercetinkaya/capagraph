export type ToastTone = "success" | "info";

export interface ToastDetail {
  message: string;
  tone?: ToastTone;
}

export function showToast(message: string, tone: ToastTone = "success"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ToastDetail>("capagraph:toast", {
      detail: { message, tone },
    })
  );
}
