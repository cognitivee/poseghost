export interface LensDevice {
  id: string;
  position: string;
  type: string;
  isVirtualDevice: boolean;
}

const PHYSICAL_LENSES = [
  ['ultra-wide-angle', 'Ultrawide'],
  ['wide-angle', 'Main'],
  ['telephoto', 'Telephoto'],
] as const;
const LOGICAL_TYPES = ['dual', 'dual-wide', 'triple', 'quad'];
const DEPTH_ONLY_TYPES = ['lidar-depth', 'time-of-flight-depth'];

export function isLogicalLens(device: LensDevice): boolean {
  return device.isVirtualDevice || LOGICAL_TYPES.includes(device.type);
}

// The input is the factory's top-level device list. A logical camera's
// physicalDevices describe its members and are not independent session inputs.
export function getRearLenses<T extends LensDevice>(
  devices: readonly T[],
  preferred: T | undefined,
  unavailable: ReadonlySet<string>,
) {
  const rear = devices.filter(
    (device) =>
      device.position === 'back' &&
      !unavailable.has(device.id) &&
      !DEPTH_ONLY_TYPES.includes(device.type),
  );
  const physical = PHYSICAL_LENSES.flatMap(([type, label]) => {
    const candidates = rear.filter((device) => device.type === type && !isLogicalLens(device));
    const device = candidates.find((candidate) => candidate.id === preferred?.id) ?? candidates[0];
    return device ? [{ device, label }] : [];
  });
  const main = physical.find(({ device }) => device.type === 'wide-angle')?.device;
  const preferredRear = rear.find((device) => device.id === preferred?.id);
  const fallback = preferredRear ?? rear.find(isLogicalLens) ?? physical[0]?.device ?? rear[0];
  const defaultDevice = main ?? fallback;
  const options: { device: T; label: string }[] = [...physical];
  if (defaultDevice && !options.some(({ device }) => device.id === defaultDevice.id)) {
    options.splice(options[0]?.device.type === 'ultra-wide-angle' ? 1 : 0, 0, {
      device: defaultDevice,
      label: isLogicalLens(defaultDevice) ? 'Rear auto' : 'Rear',
    });
  }
  return { options, defaultDevice };
}

export function resolveLens<T extends LensDevice>(
  rear: ReturnType<typeof getRearLenses<T>>,
  front: T | undefined,
  requestedFacing: 'front' | 'back',
  rearId: string | undefined,
): T | undefined {
  if (requestedFacing === 'front' && front) return front;
  return (
    rear.options.find(({ device }) => device.id === rearId)?.device ?? rear.defaultDevice ?? front
  );
}

export function neutralZoom(min: number, max: number): number {
  return Math.min(max, Math.max(min, 1));
}
