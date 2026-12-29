import { reactive } from 'vue';
import { forOwn, get } from 'lodash';

interface RefsOptions {
  validatePath?: string;
  validateParams?: unknown[];
}

interface FormRef {
  [key: string]: unknown;
}

interface Validator {
  validate: (...args: unknown[]) => Promise<unknown>;
}

const useRefs = ({ validatePath = 'validate', validateParams = [] }: RefsOptions = {}) => {
  const customRefs = reactive<Record<string, FormRef>>({});
  const setFormRef = (el: FormRef | null, key: string) => {
    if (el) {
      customRefs[key] = el;
    } else {
      delete customRefs[key];
    }
  };

  const validate = (): Promise<unknown[]> => {
    const validators: Validator[] = [];
    forOwn(customRefs, (formRef: FormRef) => {
      console.log('formRef', formRef);
      const validateFunc = get(formRef, validatePath) as ((...args: unknown[]) => Promise<unknown>) | undefined;
      if (validateFunc) {
        validators.push({
          validate: validateFunc,
        });
      }
    });
    return Promise.all(validators.map((r) => r?.validate?.(...validateParams)));
  };

  return {
    setFormRef,
    validate,
  };
};

export default useRefs;

export { useRefs };
