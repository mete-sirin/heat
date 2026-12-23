import BouncingDots from "./BouncingDots";

export default function PageLoader({ label, fullScreen = false }) {
  return (
    <div
      className={`flex w-full items-center justify-center ${fullScreen ? "min-h-dvh bg-app" : "min-h-[50dvh]"}`}
    >
      <BouncingDots label={label} />
    </div>
  );
}
