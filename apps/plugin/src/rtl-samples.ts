import { FIT_SENTENCE } from './text-fit';

/** Sample Arabic for a drawing of a right-to-left set, by the words Prism3 builds each layer with. DRAFT: no reader of Arabic has checked it. */
export const RTL_SAMPLES: Readonly<Record<string, string>> = {
  Label: 'التسمية', Placeholder: 'نص توضيحي', 'Entered text': 'نص مُدخل', 'Selected option': 'الخيار المحدد', 'This is a status message.': 'هذه رسالة حالة.', Show: 'إظهار',
  'Switch label': 'تسمية المفتاح', 'Checkbox label': 'تسمية الخانة', 'Radio option': 'خيار', 'Choice option': 'خيار', 'Supporting text': 'نص مساعد',
  [FIT_SENTENCE]: 'نص تجريبي يوضح عدد الأحرف التي تتسع في سطر واحد',
};
