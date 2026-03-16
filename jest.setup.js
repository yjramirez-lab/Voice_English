// jest.setup.js - CommonJS format for Jest
require('@testing-library/jest-dom');

// Mock next/navigation
jest.mock('next/navigation', function () {
    return {
        useRouter: function () {
            return {
                push: jest.fn(),
                replace: jest.fn(),
                prefetch: jest.fn(),
                back: jest.fn(),
            };
        },
        usePathname: function () {
            return '/';
        },
        useSearchParams: function () {
            return new URLSearchParams();
        },
    };
});

// Mock next/image - return null in test environment
jest.mock('next/image', function () {
    return {
        __esModule: true,
        default: function () {
            return null;
        },
    };
});

// Mock Speech APIs
Object.defineProperty(window, 'speechSynthesis', {
    value: {
        speak: jest.fn(),
        cancel: jest.fn(),
        getVoices: jest.fn().mockReturnValue([]),
        pending: false,
        speaking: false,
        paused: false,
        onvoiceschanged: null,
    },
    writable: true,
});

Object.defineProperty(window, 'SpeechRecognition', {
    value: jest.fn().mockImplementation(function () {
        return {
            start: jest.fn(),
            stop: jest.fn(),
            abort: jest.fn(),
            continuous: false,
            interimResults: false,
            lang: '',
            onresult: null,
            onerror: null,
            onstart: null,
            onend: null,
        };
    }),
    writable: true,
});

Object.defineProperty(window, 'webkitSpeechRecognition', {
    value: jest.fn().mockImplementation(function () {
        return {
            start: jest.fn(),
            stop: jest.fn(),
            abort: jest.fn(),
            continuous: false,
            interimResults: false,
            lang: '',
            onresult: null,
            onerror: null,
            onstart: null,
            onend: null,
        };
    }),
    writable: true,
});

// Mock AudioContext
function MockAudioContext() {
    this.state = 'running';
    this.createMediaStreamSource = jest.fn();
    this.createAnalyser = jest.fn(function () {
        return {
            fftSize: 256,
            frequencyBinCount: 128,
            getByteFrequencyData: jest.fn(),
        };
    });
    this.createScriptProcessor = jest.fn(function () {
        return {
            connect: jest.fn(),
            disconnect: jest.fn(),
            onaudioprocess: null,
        };
    });
    this.close = jest.fn().mockResolvedValue(undefined);
    this.resume = jest.fn().mockResolvedValue(undefined);
    this.suspend = jest.fn().mockResolvedValue(undefined);
}

Object.defineProperty(window, 'AudioContext', {
    value: MockAudioContext,
    writable: true,
});

// Mock MediaRecorder
function MockMediaRecorder(stream, options) {
    this.stream = stream;
    this.mimeType = (options && options.mimeType) || 'audio/webm';
    this.state = 'inactive';
}
MockMediaRecorder.isTypeSupported = jest.fn().mockReturnValue(true);
MockMediaRecorder.prototype.start = jest.fn();
MockMediaRecorder.prototype.stop = jest.fn();
MockMediaRecorder.prototype.pause = jest.fn();
MockMediaRecorder.prototype.resume = jest.fn();
MockMediaRecorder.prototype.requestData = jest.fn();
MockMediaRecorder.prototype.ondataavailable = null;
MockMediaRecorder.prototype.onstart = null;
MockMediaRecorder.prototype.onstop = null;
MockMediaRecorder.prototype.onpause = null;
MockMediaRecorder.prototype.onresume = null;
MockMediaRecorder.prototype.onerror = null;

Object.defineProperty(window, 'MediaRecorder', {
    value: MockMediaRecorder,
    writable: true,
});

// Mock navigator.mediaDevices
Object.defineProperty(navigator, 'mediaDevices', {
    value: {
        getUserMedia: jest.fn().mockResolvedValue({
            getTracks: jest.fn().mockReturnValue([{ stop: jest.fn() }]),
        }),
    },
    writable: true,
});

// Mock localStorage
var localStorageMock = {
    store: {},
    getItem: jest.fn(function (key) {
        return this.store[key] || null;
    }),
    setItem: jest.fn(function (key, value) {
        this.store[key] = value;
    }),
    removeItem: jest.fn(function (key) {
        delete this.store[key];
    }),
    clear: jest.fn(function () {
        this.store = {};
    }),
};

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
    writable: true,
});

// Clear mocks before each test
beforeEach(function () {
    jest.clearAllMocks();
    localStorageMock.store = {};
});
