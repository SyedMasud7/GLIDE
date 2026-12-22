import { useNavigate } from "react-router-dom";

export function ChooseTargetCareer({
  message = "Choose a target career in Settings to unlock personalized intelligence.",
}: {
  message?: string;
}) {
  const navigate = useNavigate();

  return (
    <div className="p-8 max-w-xl mx-auto text-center">
      <h2 className="text-2xl font-bold mb-2">Choose a target career</h2>
      <p className="text-muted-foreground mb-6">{message}</p>
      <button
        onClick={() => navigate("/settings")}
        className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium"
      >
        Open Settings
      </button>
    </div>
  );
}
