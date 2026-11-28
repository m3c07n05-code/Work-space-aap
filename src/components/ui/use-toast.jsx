export { toast } from "./toaster";

export function useToast() {
  return {
    toast: (props) => {},
    dismiss: () => {}
  };
}
