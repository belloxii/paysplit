declare module "dojah-kyc-sdk-react" {
  import type { ComponentType } from "react";
  const Dojah: ComponentType<{
    appID: string;
    publicKey: string;
    type: string;
    response: (event: string, data?: unknown) => void;
    config: { widget_id: string };
    referenceId: string;
    metadata?: Record<string, string>;
    env?: string;
  }>;
  export default Dojah;
}
