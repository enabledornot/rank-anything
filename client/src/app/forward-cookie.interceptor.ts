import { HttpInterceptorFn } from '@angular/common/http';
import { inject, REQUEST } from '@angular/core';

export const forwardCookieInterceptor: HttpInterceptorFn = (req , next) => {
    const incoming = inject(REQUEST, {optional: true});
    const cookie = incoming?.headers.get('cookie');

    if (cookie && req.url.startsWith('/api')) {
        req = req.clone({ setHeaders: {cookie}});
    }

    return next(req);
}