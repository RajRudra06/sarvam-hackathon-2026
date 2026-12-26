/**
 * From this age a child usually reads on their own, so the story asks less hand-holding: it starts at
 * the telling (the hello is one tap back on the step bar), opens on "explains the page", and offers the
 * tricky quiz first. Younger children keep the full flow. Setup offers ages 4 to 12.
 */
export const OLDER_READER_AGE = 9;

export const isOlderReader = (age: number | undefined): boolean => (age ?? 0) >= OLDER_READER_AGE;
