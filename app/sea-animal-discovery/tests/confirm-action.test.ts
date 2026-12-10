import { afterEach, expect, jest, test } from '@jest/globals';
import { Alert, Platform } from 'react-native';

import { confirmAction } from '../src/components/confirm-action';

const originalOS = Platform.OS;
const originalWindow = globalThis.window;

afterEach(() => {
  Platform.OS = originalOS;
  globalThis.window = originalWindow;
  jest.restoreAllMocks();
});

function useWebConfirm(answer: boolean) {
  Platform.OS = 'web';
  const confirm = jest.fn((_message?: string) => answer);
  globalThis.window = { confirm } as unknown as typeof globalThis.window;
  return confirm;
}

test('on web, runs the action only after the browser confirm is accepted', () => {
  const confirm = useWebConfirm(true);
  const alert = jest.spyOn(Alert, 'alert');
  const onConfirm = jest.fn();

  confirmAction('Delete account?', 'Gone for good.', 'Delete account', onConfirm);

  expect(confirm).toHaveBeenCalledWith('Delete account?\n\nGone for good.');
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(alert).not.toHaveBeenCalled();
});

test('on web, does nothing when the browser confirm is cancelled', () => {
  useWebConfirm(false);
  const onConfirm = jest.fn();

  confirmAction('Delete account?', 'Gone for good.', 'Delete account', onConfirm);

  expect(onConfirm).not.toHaveBeenCalled();
});

test('on native, shows an Alert whose destructive button runs the action', () => {
  Platform.OS = 'android';
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const onConfirm = jest.fn();

  confirmAction('Delete account?', 'Gone for good.', 'Delete account', onConfirm);

  expect(onConfirm).not.toHaveBeenCalled();
  const buttons = alert.mock.calls[0][2] ?? [];
  expect(buttons.map((button) => button.text)).toEqual(['Cancel', 'Delete account']);
  buttons[1].onPress?.();
  expect(onConfirm).toHaveBeenCalledTimes(1);
});
