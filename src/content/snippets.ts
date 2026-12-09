export const PLATFORM_C = `/* platform_x11.c — present an ARGB8888 framebuffer with XPutImage. No OpenGL. */
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

typedef struct {
  Display *dpy;
  Window win;
  GC gc;
  XImage *img;
  uint32_t *pixels; /* 0xAARRGGBB in native endian, we store 0xXXRRGGBB */
  int w, h;
  int running;
} Platform;

static double now_sec(void) {
  struct timespec ts;
  clock_gettime(CLOCK_MONOTONIC, &ts);
  return ts.tv_sec + ts.tv_nsec * 1e-9;
}

int platform_init(Platform *p, int w, int h, const char *title) {
  p->w = w; p->h = h; p->running = 1;
  p->dpy = XOpenDisplay(NULL);
  if (!p->dpy) return -1;
  int screen = DefaultScreen(p->dpy);
  p->win = XCreateSimpleWindow(p->dpy, RootWindow(p->dpy, screen),
                               32, 32, w, h, 0, 0, BlackPixel(p->dpy, screen));
  XStoreName(p->dpy, p->win, title);
  XSelectInput(p->dpy, p->win, KeyPressMask | StructureNotifyMask | ExposureMask);
  XMapWindow(p->dpy, p->win);
  p->gc = XCreateGC(p->dpy, p->win, 0, NULL);
  p->pixels = calloc((size_t)w * h, 4);
  p->img = XCreateImage(p->dpy, DefaultVisual(p->dpy, screen), 24, ZPixmap,
                        0, (char *)p->pixels, w, h, 32, w * 4);
  return 0;
}

void platform_poll(Platform *p) {
  while (XPending(p->dpy)) {
    XEvent e; XNextEvent(p->dpy, &e);
    if (e.type == KeyPress) p->running = 0;
  }
}

void platform_present(Platform *p) {
  XPutImage(p->dpy, p->win, p->gc, p->img, 0, 0, 0, 0, p->w, p->h);
  XFlush(p->dpy);
}

void platform_shutdown(Platform *p) {
  p->img->data = NULL; /* we own pixels */
  XDestroyImage(p->img);
  free(p->pixels);
  XFreeGC(p->dpy, p->gc);
  XDestroyWindow(p->dpy, p->win);
  XCloseDisplay(p->dpy);
}
`

export const WRITE_PPM = `def write_ppm(path: str, w: int, h: int, rgb: bytes) -> None:
    """Uncompressed 8-bit PPM. Open it in any image viewer."""
    with open(path, "wb") as f:
        f.write(f"P6\\n{w} {h}\\n255\\n".encode("ascii"))
        f.write(rgb)
`
