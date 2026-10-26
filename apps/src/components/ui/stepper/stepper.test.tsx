import { fireEvent } from '@testing-library/react';

import { screen, userEvent, view } from '@/testing/test-utils';

import {
  Stepper,
  StepperContent,
  StepperItem,
  StepperNav,
  StepperTrigger,
} from './stepper';

const steps = [{ id: 'profile' }, { id: 'password' }, { id: 'review' }];

test('controlled navigation waits for the form to accept the requested step', async () => {
  const change = vi.fn();
  const user = userEvent.setup();
  view(
    <Stepper steps={steps} value="profile" onValueChange={change}>
      <StepperNav aria-label="Account setup">
        {steps.map((step) => (
          <StepperItem key={step.id} stepId={step.id}>
            <StepperTrigger>{step.id}</StepperTrigger>
          </StepperItem>
        ))}
      </StepperNav>
      <StepperContent value="profile">Profile fields</StepperContent>
      <StepperContent value="password">Password fields</StepperContent>
      <StepperContent value="review">Review</StepperContent>
    </Stepper>,
  );
  await user.click(screen.getByRole('tab', { name: 'password' }));
  expect(change).toHaveBeenCalledWith('password');
  expect(screen.getByRole('tab', { name: 'profile' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(screen.getByRole('tabpanel', { name: 'profile' })).toHaveTextContent(
    'Profile fields',
  );
  expect(screen.queryByText('Password fields')).not.toBeInTheDocument();
  await user.keyboard('{Enter}');
  expect(screen.getByRole('tab', { name: 'profile' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('arrow and boundary keys skip disabled steps without submitting the form', async () => {
  const submit = vi.fn((event) => event.preventDefault());
  const change = vi.fn();
  const user = userEvent.setup();
  view(
    <form onSubmit={submit}>
      <Stepper steps={steps} value="review" onValueChange={change}>
        <StepperNav aria-label="Account setup">
          {steps.map((step) => (
            <StepperItem
              key={step.id}
              stepId={step.id}
              disabled={step.id === 'password'}
            >
              <StepperTrigger>{step.id}</StepperTrigger>
            </StepperItem>
          ))}
        </StepperNav>
      </Stepper>
    </form>,
  );
  await user.tab();
  expect(screen.getByRole('tab', { name: 'review' })).toHaveFocus();
  await user.keyboard('{Home}');
  expect(screen.getByRole('tab', { name: 'profile' })).toHaveFocus();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: 'review' })).toHaveFocus();
  await user.keyboard('{ArrowLeft}{Enter}');
  expect(change).toHaveBeenCalledWith('profile');
  expect(submit).not.toHaveBeenCalled();
});

test('asChild preserves tab semantics, keyboard navigation, and consumer handlers', async () => {
  const change = vi.fn();
  const click = vi.fn();
  const keyDown = vi.fn();
  const user = userEvent.setup();
  view(
    <Stepper steps={steps} value="profile" onValueChange={change}>
      <StepperNav aria-label="Account setup">
        {steps.map((step) => (
          <StepperItem key={step.id} stepId={step.id}>
            <StepperTrigger asChild onClick={click} onKeyDown={keyDown}>
              <button>{step.id}</button>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperNav>
    </Stepper>,
  );
  const profile = screen.getByRole('tab', { name: 'profile' });
  await user.tab();
  expect(profile).toHaveFocus();
  expect(fireEvent.keyDown(profile, { key: 'ArrowDown' })).toBe(true);
  expect(profile).toHaveFocus();
  await user.keyboard('{ArrowRight}{Enter}');
  expect(keyDown).toHaveBeenCalled();
  expect(change).toHaveBeenLastCalledWith('password');
  await user.click(screen.getByRole('tab', { name: 'review' }));
  expect(click).toHaveBeenCalledOnce();
  expect(change).toHaveBeenLastCalledWith('review');
});

test('consumer handlers can prevent navigation without replacing keyboard behavior', async () => {
  const change = vi.fn();
  const user = userEvent.setup();
  view(
    <Stepper steps={steps} value="profile" onValueChange={change}>
      <StepperNav aria-label="Account setup">
        {steps.map((step) => (
          <StepperItem key={step.id} stepId={step.id}>
            <StepperTrigger
              onClick={(event) => event.preventDefault()}
              onKeyDown={(event) => event.preventDefault()}
            >
              {step.id}
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperNav>
    </Stepper>,
  );
  await user.tab();
  await user.keyboard('{ArrowRight}{Enter}');
  expect(screen.getByRole('tab', { name: 'profile' })).toHaveFocus();
  await user.click(screen.getByRole('tab', { name: 'review' }));
  expect(change).not.toHaveBeenCalled();
});
