'use strict';

const { clear, fillBackground, drawText, drawRect } = require('../src/renderer');

function makeMockCtx() {
  return {
    clearRect: jest.fn(),
    fillRect: jest.fn(),
    fillText: jest.fn(),
    putImageData: jest.fn(),
    fillStyle: null,
    font: null,
    textAlign: null,
    canvas: { width: 800, height: 256 },
  };
}

describe('clear', () => {
  test('calls clearRect with correct dimensions', () => {
    const ctx = makeMockCtx();
    clear(ctx, 800, 256);
    expect(ctx.clearRect).toHaveBeenCalledTimes(1);
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 800, 256);
  });
});

describe('fillBackground', () => {
  test('sets fillStyle and calls fillRect with full dimensions', () => {
    const ctx = makeMockCtx();
    fillBackground(ctx, 800, 256, '#112233');
    expect(ctx.fillStyle).toBe('#112233');
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 800, 256);
  });

  test('defaults to black when no color provided', () => {
    const ctx = makeMockCtx();
    fillBackground(ctx, 400, 300);
    expect(ctx.fillStyle).toBe('#000000');
  });
});

describe('drawText', () => {
  test('calls fillText with given text and position', () => {
    const ctx = makeMockCtx();
    drawText(ctx, 'HELLO', 100, 50);
    expect(ctx.fillText).toHaveBeenCalledWith('HELLO', 100, 50);
  });

  test('applies default font and color', () => {
    const ctx = makeMockCtx();
    drawText(ctx, 'TEST', 0, 0);
    expect(ctx.font).toBe('16px monospace');
    expect(ctx.fillStyle).toBe('#ffffff');
    expect(ctx.textAlign).toBe('left');
  });

  test('applies custom options', () => {
    const ctx = makeMockCtx();
    drawText(ctx, 'CUSTOM', 10, 20, {
      font: '24px monospace',
      color: '#ff0000',
      align: 'center',
    });
    expect(ctx.font).toBe('24px monospace');
    expect(ctx.fillStyle).toBe('#ff0000');
    expect(ctx.textAlign).toBe('center');
    expect(ctx.fillText).toHaveBeenCalledWith('CUSTOM', 10, 20);
  });
});

describe('drawRect', () => {
  test('calls fillRect with given coordinates and dimensions', () => {
    const ctx = makeMockCtx();
    drawRect(ctx, 10, 20, 100, 50, '#00ff00');
    expect(ctx.fillStyle).toBe('#00ff00');
    expect(ctx.fillRect).toHaveBeenCalledWith(10, 20, 100, 50);
  });

  test('defaults to white when no color provided', () => {
    const ctx = makeMockCtx();
    drawRect(ctx, 0, 0, 10, 10);
    expect(ctx.fillStyle).toBe('#ffffff');
  });
});
