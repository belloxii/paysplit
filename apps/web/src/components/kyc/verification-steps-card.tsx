import { CheckCircle2, Fingerprint, IdCard, ShieldCheck, UserRound } from "lucide-react";

type VerificationStepsCardProps = {
  activeStep?: 1 | 2 | 3 | undefined;
  completed?: boolean;
  statusLabel?: string | undefined;
};

const steps = [
  {
    title: "Profile Basics",
    description: "Your basic account profile is ready.",
    icon: UserRound,
  },
  {
    title: "Identity Verification",
    description: "Verify your identity using the provider’s secure BVN/NIN flow.",
    icon: IdCard,
  },
  {
    title: "Biometrics Liveness",
    description: "Complete the selfie and liveness prompts in the same secure Dojah session.",
    icon: Fingerprint,
  },
] as const;

export function VerificationStepsCard({
  activeStep,
  completed = false,
  statusLabel,
}: VerificationStepsCardProps) {
  return (
    <section className="card kyc-steps-card">
      <div className="sectiontitle">
        <div>
          <h3>Verification steps</h3>
          <p className="hint">Dojah handles identity and liveness in one secure provider flow.</p>
        </div>
        {statusLabel && (
          <span className={completed ? "badge success" : "badge pending"}>{statusLabel}</span>
        )}
      </div>
      {steps.map((step, index) => {
        const stepNumber = (index + 1) as 1 | 2 | 3;
        const done = completed || (activeStep !== undefined && stepNumber < activeStep);
        const active = !completed && stepNumber === activeStep;
        const Icon = step.icon;

        return (
          <article
            className={done ? "kyc-step complete" : active ? "kyc-step active" : "kyc-step"}
            key={step.title}
          >
            <span>{done ? <CheckCircle2 size={19} /> : <Icon size={19} />}</span>
            <div>
              <small>STEP {stepNumber}</small>
              <b>{step.title}</b>
              <p>{step.description}</p>
            </div>
          </article>
        );
      })}
      <div className="kyc-privacy-note">
        <ShieldCheck size={17} />
        <p>
          <b>Your information is handled securely.</b> Your selected identity number is encrypted
          before storage and is never displayed again. Dojah separately performs identity and
          liveness checks.
        </p>
      </div>
    </section>
  );
}
