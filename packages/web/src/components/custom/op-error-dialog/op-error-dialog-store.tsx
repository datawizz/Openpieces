import { create } from 'zustand';

type OpErrorDialogParams = {
  title: string;
  description: React.ReactNode;
  error: unknown;
};
interface OpErrorDialogStore {
  params: OpErrorDialogParams | null;
  openDialog: (params: OpErrorDialogParams) => void;
  closeDialog: () => void;
}

export const useOpErrorDialogStore = create<OpErrorDialogStore>((set) => ({
  params: null,
  openDialog: (params) => set({ params }),
  closeDialog: () => set({ params: null }),
}));
