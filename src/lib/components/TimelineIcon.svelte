<script lang="ts">
  /**
   * Icon for an aggregation timeline content kind.
   */
  import type { TimelineKindIconProps } from '#lib/interfaces/ui.ts';

  let { kind }: TimelineKindIconProps = $props();

  const ICONS: Record<string, string> = {
    image:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H19q0.83,0 1.41,0.59T21,5V19q0,0.82-0.59,1.41T19,21H5Zm0-2H19V5H5V19Zm1-2H18l-3.75-5l-3,4L9,13L6,17ZM5,19V5V19Z"/></svg>',
    code: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M9.6,15.6L11,14.18L8.83,12L11,9.82L9.6,8.4L6,12l3.6,3.6Zm4.8,0L18,12L14.4,8.4L13,9.82L15.18,12L13,14.18l1.4,1.43ZM5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H19q0.83,0 1.41,0.59T21,5V19q0,0.82-0.59,1.41T19,21H5Zm0-2H19V5H5V19ZM5,5V19V5Z"/></svg>',
    task: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M10.6,16.2l7.05-7.05l-1.4-1.4L10.6,13.4L7.75,10.55l-1.4,1.4L10.6,16.2ZM5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H19q0.83,0 1.41,0.59T21,5V19q0,0.82-0.59,1.41T19,21H5Zm0-2H19V5H5V19ZM5,5V19V5Z"/></svg>',
    list: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M9,19V17H21v2H9Zm0-6V11H21v2H9ZM9,7V5H21V7H9ZM5,20q-0.83,0-1.41-0.59T3,18t0.59-1.41T5,16t1.41,0.59Q7,17.18 7,18T6.41,19.41T5,20Zm0-6q-0.83,0-1.41-0.59T3,12t0.59-1.41T5,10t1.41,0.59Q7,11.18 7,12T6.41,13.41T5,14ZM3.59,7.41Q3,6.82 3,6T3.59,4.59T5,4T6.41,4.59Q7,5.18 7,6T6.41,7.41T5,8T3.59,7.41Z"/></svg>',
    quote:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M5.7,18L8,14q-1.65,0-2.82-1.18T4,10T5.18,7.18T8,6t2.83,1.18T12,10q0,0.57-0.14,1.06T11.45,12L8,18H5.7Zm9,0L17,14q-1.65,0-2.82-1.18T13,10t1.18-2.82T17,6t2.83,1.18T21,10q0,0.57-0.14,1.06T20.45,12L17,18H14.7ZM9.06,11.06Q9.5,10.63 9.5,10T9.06,8.94T8,8.5T6.94,8.94T6.5,10t0.44,1.06T8,11.5t1.06-0.44Zm9,0Q18.5,10.63 18.5,10T18.06,8.94T17,8.5T15.94,8.94T15.5,10t0.44,1.06T17,11.5t1.06-0.44ZM17,10ZM8,10Z"/></svg>',
    table:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H19q0.83,0 1.41,0.59T21,5V19q0,0.82-0.59,1.41T19,21H5Zm6-6H5v4h6V15Zm2,0v4h6V15H13Zm-2-2V9H5v4h6Zm2,0h6V9H13v4ZM5,7H19V5H5V7Z"/></svg>',
    text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M3,18V16H15v2H3Zm0-5V11H21v2H3ZM3,8V6H21V8H3Z"/></svg>',
  };

  let svg = $derived(ICONS[kind] ?? ICONS.text);
</script>

{@html svg}
