import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const logo = "data:image/png;base64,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";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          borderRadius: 36,
          overflow: "hidden",
          position: "relative",
        }}
      >
        <img
          src={logo}
          width="120"
          height="45"
          style={{ position: "absolute", left: 30, top: 67 }}
        />
      </div>
    ),
    size,
  );
}
