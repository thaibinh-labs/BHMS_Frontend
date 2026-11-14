// Adapted from Shadcn Studio @ss-components/stepper-10 (radix-nova).
// BHMS owns controlled navigation, focus styling, and Tailwind v3 compatibility.
import { Slot } from '@radix-ui/react-slot';
import * as Stepperize from '@stepperize/react';
import type { HTMLAttributes } from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

import { cn } from '@/utils/cn';

// Types
type StepperOrientation = 'horizontal' | 'vertical';
type StepState = 'active' | 'completed' | 'inactive' | 'loading';
type StepIndicators = {
  active?: React.ReactNode;
  completed?: React.ReactNode;
  inactive?: React.ReactNode;
  loading?: React.ReactNode;
};

type StepDefinition = {
  id: string;
  title?: string;
  description?: string;
  icon?: React.ReactElement;
};

interface StepperContextValue {
  stepper: ReturnType<
    ReturnType<typeof Stepperize.defineStepper>['useStepper']
  >;
  steps: StepDefinition[];
  currentValue: string;
  changeValue: (value: string) => void;
  instanceId: string;
  orientation: StepperOrientation;
  configOrientation: StepperOrientation;
  responsive?: boolean;
  registerTrigger: (node: HTMLButtonElement | null, remove?: boolean) => void;
  triggerNodes: HTMLButtonElement[];
  focusNext: (currentIdx: number) => void;
  focusPrev: (currentIdx: number) => void;
  focusFirst: () => void;
  focusLast: () => void;
  indicators: StepIndicators;
}

interface StepItemContextValue {
  step: StepDefinition;
  index: number;
  state: StepState;
  isDisabled: boolean;
  isLoading: boolean;
}

const StepperContext = createContext<StepperContextValue | undefined>(
  undefined,
);

const StepItemContext = createContext<StepItemContextValue | undefined>(
  undefined,
);

function useStepper() {
  const ctx = useContext(StepperContext);

  if (!ctx) throw new Error('useStepper must be used within a Stepper');

  return ctx;
}

function useStepItem() {
  const ctx = useContext(StepItemContext);

  if (!ctx) throw new Error('useStepItem must be used within a StepperItem');

  return ctx;
}

interface StepperProps extends HTMLAttributes<HTMLDivElement> {
  steps: StepDefinition[];
  defaultValue?: string;
  orientation?: StepperOrientation;
  responsive?: boolean;
  indicators?: StepIndicators;
  value?: string;
  onValueChange?: (value: string) => void;
}

function Stepper({
  steps,
  defaultValue,
  orientation = 'horizontal',
  responsive = false,
  className,
  children,
  indicators = {},
  value,
  onValueChange,
  ...props
}: StepperProps) {
  // Define stepper once — steps are expected to be stable references
  const stepperDefRef = useRef<Stepperize.StepperDefinition<
    StepDefinition[]
  > | null>(null);

  if (stepperDefRef.current === null) {
    stepperDefRef.current = Stepperize.defineStepper(steps);
  }

  const stepper = stepperDefRef.current.useStepper({
    defaultStep: defaultValue || steps[0]?.id,
  });

  const instanceId = useId();

  const currentValue = value ?? stepper.current.id;

  const changeValue = useCallback(
    (next: string) => {
      if (value === undefined) void stepper.goTo(next);
      onValueChange?.(next);
    },
    [value, stepper, onValueChange],
  );

  const triggerNodes = useRef<HTMLButtonElement[]>([]).current;

  // Track viewport breakpoint (tailwind md = 768px). If `responsive` is true
  // and the configured orientation is horizontal, switch to vertical on
  // Viewport width smaller than md.
  const [isMdUp, setIsMdUp] = useState<boolean>(() =>
    responsive && typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 768px)').matches
      : true,
  );

  useEffect(() => {
    if (!responsive) return;

    const mql = window.matchMedia('(min-width: 768px)');

    const handler = (e: MediaQueryListEvent | MediaQueryList) =>
      setIsMdUp('matches' in e ? e.matches : mql.matches);

    mql.addEventListener('change', handler);

    return () => mql.removeEventListener('change', handler);
  }, [responsive]);

  // Register/unregister triggers
  const registerTrigger = useCallback(
    (node: HTMLButtonElement | null, remove = false) => {
      if (!node) return;
      const index = triggerNodes.indexOf(node);
      if (remove && index !== -1) triggerNodes.splice(index, 1);
      else if (!remove && index === -1) triggerNodes.push(node);
    },
    [triggerNodes],
  );

  // Disabled steps are never keyboard destinations.
  const focusAt = useCallback(
    (currentIdx: number, direction: number) => {
      for (let offset = 1; offset <= triggerNodes.length; offset++) {
        const index =
          (currentIdx + direction * offset + triggerNodes.length) %
          triggerNodes.length;
        const node = triggerNodes[index];

        if (!node.disabled && node.getAttribute('aria-disabled') !== 'true') {
          node.focus();

          return;
        }
      }
    },
    [triggerNodes],
  );
  const focusNext = useCallback(
    (index: number) => focusAt(index, 1),
    [focusAt],
  );
  const focusPrev = useCallback(
    (index: number) => focusAt(index, -1),
    [focusAt],
  );
  const focusFirst = useCallback(
    () =>
      triggerNodes
        .find(
          (node) =>
            !node.disabled && node.getAttribute('aria-disabled') !== 'true',
        )
        ?.focus(),
    [triggerNodes],
  );
  const focusLast = useCallback(
    () =>
      [...triggerNodes]
        .reverse()
        .find(
          (node) =>
            !node.disabled && node.getAttribute('aria-disabled') !== 'true',
        )
        ?.focus(),
    [triggerNodes],
  );

  // Determine effective orientation when responsive behavior is enabled.
  const effectiveOrientation: StepperOrientation = useMemo(() => {
    if (responsive && orientation === 'horizontal') {
      return isMdUp ? 'horizontal' : 'vertical';
    }

    return orientation;
  }, [responsive, orientation, isMdUp]);

  // Context value
  const contextValue = useMemo<StepperContextValue>(
    () => ({
      stepper,
      steps,
      currentValue,
      changeValue,
      instanceId,
      orientation: effectiveOrientation,
      configOrientation: orientation,
      responsive,
      registerTrigger,
      focusNext,
      focusPrev,
      focusFirst,
      focusLast,
      triggerNodes,
      indicators,
    }),
    [
      stepper,
      steps,
      currentValue,
      changeValue,
      instanceId,
      effectiveOrientation,
      orientation,
      responsive,
      registerTrigger,
      focusNext,
      focusPrev,
      focusFirst,
      focusLast,
      triggerNodes,
      indicators,
    ],
  );

  return (
    <StepperContext.Provider value={contextValue}>
      <div
        data-slot="stepper"
        className={cn('w-full', className)}
        data-orientation={effectiveOrientation}
        {...props}
      >
        {children}
      </div>
    </StepperContext.Provider>
  );
}

interface StepperItemProps extends React.HTMLAttributes<HTMLDivElement> {
  stepId: string;
  completed?: boolean;
  disabled?: boolean;
  loading?: boolean;
}

function StepperItem({
  stepId,
  completed,
  disabled = false,
  loading = false,
  className,
  children,
  ...props
}: StepperItemProps) {
  const { steps, currentValue } = useStepper();

  const stepIndex = steps.findIndex((item) => item.id === stepId);
  const currentIndex = steps.findIndex((item) => item.id === currentValue);
  const step = steps.find((s) => s.id === stepId)!;

  const state: StepState =
    currentIndex === stepIndex
      ? 'active'
      : completed ?? stepIndex < currentIndex
        ? 'completed'
        : 'inactive';

  const isLoading = loading && currentIndex === stepIndex;

  return (
    <StepItemContext.Provider
      value={{ step, index: stepIndex, state, isDisabled: disabled, isLoading }}
    >
      <div
        data-slot="stepper-item"
        className={cn(
          'group/step flex items-center justify-center [&:not(:last-child)]:flex-1 group-data-[orientation=horizontal]/stepper-nav:flex-row group-data-[orientation=vertical]/stepper-nav:flex-col',
          className,
        )}
        data-state={state}
        {...(isLoading ? { 'data-loading': true } : {})}
        {...props}
      >
        {children}
      </div>
    </StepItemContext.Provider>
  );
}

interface StepperTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

function StepperTrigger({
  asChild = false,
  className,
  children,
  tabIndex,
  onClick,
  onKeyDown,
  ...props
}: StepperTriggerProps) {
  const { state, isLoading } = useStepItem();
  const {
    currentValue,
    changeValue,
    instanceId,
    registerTrigger,
    triggerNodes,
    focusNext,
    focusPrev,
    focusFirst,
    focusLast,
    orientation,
  } = useStepper();

  const { step, isDisabled } = useStepItem();

  const isSelected = currentValue === step.id;
  const id = `${instanceId}-tab-${step.id}`;
  const panelId = `${instanceId}-panel-${step.id}`;

  // Register this trigger via callback ref for correct mount/unmount handling
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const triggerRef = useCallback(
    (node: HTMLButtonElement | null) => {
      if (node) {
        btnRef.current = node;
        registerTrigger(node);
      } else if (btnRef.current) {
        registerTrigger(btnRef.current, true);
        btnRef.current = null;
      }
    },
    [registerTrigger],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const myIdx = triggerNodes.findIndex((node) => node === btnRef.current);
    const horizontal = orientation === 'horizontal';

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        if (horizontal !== (e.key === 'ArrowRight')) return;
        e.preventDefault();
        if (myIdx !== -1 && focusNext) focusNext(myIdx);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        if (horizontal !== (e.key === 'ArrowLeft')) return;
        e.preventDefault();
        if (myIdx !== -1 && focusPrev) focusPrev(myIdx);
        break;
      case 'Home':
        e.preventDefault();
        if (focusFirst) focusFirst();
        break;
      case 'End':
        e.preventDefault();
        if (focusLast) focusLast();
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (!isDisabled) changeValue(step.id);
        break;
    }
  };

  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      ref={triggerRef}
      type="button"
      role="tab"
      id={id}
      aria-selected={isSelected}
      aria-disabled={isDisabled || undefined}
      aria-controls={panelId}
      tabIndex={typeof tabIndex === 'number' ? tabIndex : isSelected ? 0 : -1}
      data-slot="stepper-trigger"
      data-state={state}
      data-loading={isLoading}
      className={cn(
        'inline-flex cursor-pointer items-center outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60',
        'gap-2.5 rounded-control',
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !isDisabled) changeValue(step.id);
      }}
      onKeyDown={handleKeyDown}
      disabled={isDisabled}
      {...props}
    >
      {children}
    </Comp>
  );
}

interface StepperIndicatorProps extends React.ComponentProps<'div'> {
  variant?: 'default' | 'outline';
}

function StepperIndicator({
  children,
  className,
  variant = 'default',
  ...props
}: StepperIndicatorProps) {
  const { state, isLoading, step } = useStepItem();
  const { indicators } = useStepper();

  const base =
    'relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-control text-body font-medium transition-colors motion-reduce:transition-none';

  const defaultClasses = cn(
    'border-background bg-muted data-[state=completed]:bg-primary data-[state=completed]:text-primary-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground ring-offset-background group-data-[state=active]/step:ring-primary/30 group-data-[state=active]/step:ring-2 group-data-[state=active]/step:ring-offset-2',
    base,
  );

  const outlineClasses = cn(
    'bg-transparent border border-primary/20 text-muted-foreground data-[state=completed]:border-foreground data-[state=completed]:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground',
    base,
  );

  const classes = variant === 'outline' ? outlineClasses : defaultClasses;

  return (
    <div
      data-slot="stepper-indicator"
      data-state={state}
      className={cn(classes, className)}
      {...props}
    >
      <div className="absolute">
        {(isLoading ? indicators?.loading : indicators?.[state]) ??
          (step?.icon ? (
            <span className="[&>svg]:size-4">{step.icon}</span>
          ) : (
            children
          ))}
      </div>
    </div>
  );
}

function StepperSeparator({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  const { state } = useStepItem();

  return (
    <div
      {...props}
      data-slot="stepper-separator"
      data-state={state}
      className={cn(
        'bg-muted group-data-[state=completed]/step:bg-primary m-2 rounded-sm transition-colors duration-500 group-data-[orientation=horizontal]/stepper-nav:h-0.5 group-data-[orientation=horizontal]/stepper-nav:flex-1 group-data-[orientation=vertical]/stepper-nav:h-12 group-data-[orientation=vertical]/stepper-nav:w-0.5',
        className,
      )}
    />
  );
}

function StepperTitle({
  children,
  className,
  ...props
}: React.ComponentProps<'span'>) {
  const { state } = useStepItem();

  return (
    <span
      {...props}
      data-slot="stepper-title"
      data-state={state}
      className={cn('text-body font-medium', className)}
    >
      {children}
    </span>
  );
}

function StepperDescription({
  children,
  className,
  ...props
}: React.ComponentProps<'div'>) {
  const { state } = useStepItem();

  return (
    <div
      {...props}
      data-slot="stepper-description"
      data-state={state}
      className={cn(
        'text-muted-foreground text-metadata font-medium',
        className,
      )}
    >
      {children}
    </div>
  );
}

function StepperNav({
  children,
  className,
  ...props
}: React.ComponentProps<'div'>) {
  const { currentValue, orientation, configOrientation, responsive } =
    useStepper();

  const responsiveNavClasses =
    responsive && configOrientation === 'horizontal'
      ? 'flex-col md:flex-row md:w-full'
      : '';

  return (
    <div
      role="tablist"
      aria-orientation={orientation}
      {...props}
      data-slot="stepper-nav"
      data-state={currentValue}
      data-orientation={orientation}
      className={cn(
        'group/stepper-nav inline-flex data-[orientation=horizontal]:w-full data-[orientation=horizontal]:flex-row data-[orientation=vertical]:flex-col',
        responsiveNavClasses,
        className,
      )}
    >
      {children}
    </div>
  );
}

function StepperPanel({
  children,
  className,
  ...props
}: React.ComponentProps<'div'>) {
  const { currentValue } = useStepper();

  return (
    <div
      {...props}
      data-slot="stepper-panel"
      data-state={currentValue}
      className={cn('w-full', className)}
    >
      {children}
    </div>
  );
}

interface StepperContentProps extends React.ComponentProps<'div'> {
  value: string;
  forceMount?: boolean;
}

function StepperContent({
  value,
  forceMount,
  children,
  className,
  ...props
}: StepperContentProps) {
  const { currentValue, instanceId } = useStepper();

  const isActive = value === currentValue;

  return (
    <div
      {...props}
      role="tabpanel"
      id={`${instanceId}-panel-${value}`}
      aria-labelledby={`${instanceId}-tab-${value}`}
      data-slot="stepper-content"
      data-state={currentValue}
      className={cn('w-full', className, !isActive && forceMount && 'hidden')}
      hidden={!isActive}
    >
      {(isActive || forceMount) && children}
    </div>
  );
}

export {
  useStepper,
  useStepItem,
  Stepper,
  StepperItem,
  StepperTrigger,
  StepperIndicator,
  StepperSeparator,
  StepperTitle,
  StepperDescription,
  StepperPanel,
  StepperContent,
  StepperNav,
  type StepperProps,
  type StepperItemProps,
  type StepperTriggerProps,
  type StepperContentProps,
};
