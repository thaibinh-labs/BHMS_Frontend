import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

import {
  Stepper,
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperPanel,
  StepperTitle,
  StepperTrigger,
} from '@/components/ui/stepper';
import { translate, useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

export const userCreateSteps = (t: Translate = translate) => [
  { id: 'account', title: t('common:account') },
  { id: 'access', title: t('users:accessPermissions') },
  { id: 'review', title: t('common:confirm') },
];

/** Shadcn Studio stepper-10, with form-owned validation and visited-stage navigation. */
export const UserCreateStepper = ({
  step,
  visited,
  completed,
  disabled,
  onStepChange,
  children,
}: {
  step: number;
  visited: number;
  completed: boolean[];
  disabled: boolean;
  onStepChange: (step: number) => void;
  children: ReactNode;
}) => {
  const t = useTranslate();

  return (
    <Stepper
      steps={userCreateSteps(t)}
      value={userCreateSteps(t)[step].id}
      onValueChange={(value) => {
        const target = userCreateSteps(t).findIndex(
          (item) => item.id === value,
        );
        if (!disabled && target >= 0 && target <= visited && target !== step)
          onStepChange(target);
      }}
      orientation="horizontal"
      indicators={{
        completed: <Check aria-hidden="true" className="size-4" />,
      }}
      className="min-w-0 space-y-6 sm:space-y-8"
    >
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {t('users:stepProgress', {
          v0: step + 1,
          v1: userCreateSteps(t).length,
          v2: userCreateSteps(t)[step].title,
        })}
      </p>
      <StepperNav
        aria-label={t('users:accountCreationSteps')}
        className="mx-auto flex max-w-3xl gap-0"
      >
        {userCreateSteps(t).map((item, index) => (
          <StepperItem
            key={item.id}
            stepId={item.id}
            completed={completed[index] ?? false}
            disabled={disabled || index > visited}
            className="relative min-w-0 flex-1 items-start"
          >
            {index < userCreateSteps(t).length - 1 && (
              <span
                aria-hidden="true"
                data-slot="wizard-connector"
                className={`pointer-events-none absolute left-[calc(50%+1rem)] top-6 h-px w-[calc(100%-2rem)] ${completed[index] ? 'bg-primary' : 'bg-border'}`}
              />
            )}
            <StepperTrigger
              aria-label={item.title}
              aria-description={
                index === step
                  ? t('users:current')
                  : completed[index]
                    ? t('users:informationEntered')
                    : index <= visited
                      ? t('users:incomplete')
                      : t('users:notStarted')
              }
              aria-current={step === index ? 'step' : undefined}
              className="group relative z-10 min-h-20 w-full flex-col items-center justify-start gap-2 rounded-control p-2 text-muted-foreground transition-colors hover:text-primary active:text-primary-active disabled:opacity-60 data-[state=active]:text-primary motion-reduce:transition-none"
            >
              <StepperIndicator aria-hidden="true">
                {index + 1}
              </StepperIndicator>
              <span className="min-w-0 space-y-1">
                <StepperTitle className="block text-sm underline-offset-4 group-hover:underline group-focus-visible:underline">
                  {item.title}
                </StepperTitle>
              </span>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperNav>
      <StepperPanel className="min-w-0">
        {userCreateSteps(t).map((item, index) => (
          <StepperContent key={item.id} value={item.id}>
            {step === index && children}
          </StepperContent>
        ))}
      </StepperPanel>
    </Stepper>
  );
};
