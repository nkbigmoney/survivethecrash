// Which Google account runs the site. Only a one-way fingerprint of its account number is kept here:
// it can recognise the owner after Google has signed them in, but it can't be turned back into the number or used to sign in.
const OWNER = '0c768f34cc520f2114b80cacb79ee3bb841c6780a869b49be4669ef0a01069d0';
/** Is this Google account number the owner's? */
export async function isOwner(sub) {
    if (typeof sub !== 'string' || !sub)
        return false;
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('owner|' + sub));
    return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('') === (process.env.OWNER_FINGERPRINT || OWNER);
}
