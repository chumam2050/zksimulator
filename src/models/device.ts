class Device {
    deviceId: string;
    deviceName: string;

    constructor(deviceId: string, deviceName: string) {
        this.deviceId = deviceId;
        this.deviceName = deviceName;
    }

    getDeviceInfo() {
        return {
            deviceId: this.deviceId,
            deviceName: this.deviceName
        };
    }

    updateDeviceName(newName: string) {
        this.deviceName = newName;
    }
}

export default Device;