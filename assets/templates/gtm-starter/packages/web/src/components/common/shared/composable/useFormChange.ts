import { watch, ref, nextTick } from 'vue';
import microdiff from 'microdiff';
import { cloneDeep, forOwn, startsWith, get, isFunction, isUndefined, isNil, isArray, has } from 'lodash';

interface DiffItem {
  path: (string | number)[];
  value: unknown;
  type: 'CREATE' | 'REMOVE' | 'CHANGE';
}

interface DependencyConfig {
  dependOn: string | string[];
  changeValue?: ((value: unknown, path: string, diff: DiffItem, formState: Record<string, unknown>) => void) | unknown;
  visible?: boolean | ((...args: unknown[]) => boolean);
}

interface FormChangeOptions {
  dependencyMap?: Record<string, DependencyConfig>;
  immediate?: boolean;
}

interface FormState {
  [key: string]: unknown;
}

// TODO: 均一化formState,支持reactive及ref
const useFormChange = (formState: FormState, options?: FormChangeOptions) => {
  // deep watch formState，oldValue与newValue的相同，因此需要缓存oldValue
  let oldFormState = cloneDeep(formState);
  // 是否启用formChange
  const enableChange = ref(true);

  watch(
    () => formState,
    (newVal: FormState) => {
      const diff = microdiff(oldFormState, cloneDeep(newVal)) as DiffItem[];
      oldFormState = cloneDeep(newVal);
      const dependencyMap = options?.dependencyMap || {};

      if (!enableChange.value) {
        return;
      }

      forOwn(dependencyMap, (value: DependencyConfig, key: string) => {
        let formStatePath = '';
        const changedDep = diff.find((item: DiffItem) => {
          const dependOn = isArray(value.dependOn) ? value.dependOn : [value.dependOn];
          return dependOn.find((changedPath: string) => {
            const bingo = startsWith(item.path.join('.'), changedPath);
            if (bingo) {
              formStatePath = changedPath;
            }
            return bingo;
          });
        });
        if (changedDep) {
          // 执行changeValue回调
          if (isFunction(value?.changeValue)) {
            (value.changeValue as (val: unknown, path: string, diff: DiffItem, state: FormState) => void)(
              changedDep.value,
              formStatePath,
              changedDep,
              formState
            );
          } else if (has(value, 'changeValue')) {
            formState[key] = value.changeValue;
          }
        }
      });
    },
    {
      immediate: !!options?.immediate,
      deep: true,
    },
  );

  function setFormChangeEnabled(enable: boolean): void {
    enableChange.value = enable;
  }

  const checkVisible = (path: string): boolean => {
    const dependencyMap = options?.dependencyMap || {};
    const target = dependencyMap[path];
    if (!target) {
      return true;
    }
    const dependOn = isArray(target.dependOn) ? target.dependOn : [target.dependOn];
    const dependenciesValue = dependOn.map((dependPath: string) => get(formState, dependPath));
    if (isFunction(target?.visible)) {
      // 如果是函数，将依赖值的最新值传入
      return (target.visible as (...args: unknown[]) => boolean)(...dependenciesValue);
    } else if (isUndefined(target?.visible)) {
      // 如果无定义，则根据dependOn的字段值来判断是否显示. 必须都为!isNil
      return dependenciesValue.every((value: unknown) => !isNil(value));
    }
    // 如果有定义则返回设定的值
    return target.visible as boolean;
  };

  const changeFormItemAfterStopDepend = async (callback?: () => Promise<void> | void): Promise<void> => {
    if (isFunction(callback)) {
      setFormChangeEnabled(false);
      await callback();
      nextTick(() => {
        setFormChangeEnabled(true);
      });
    }
  };

  return { checkVisible, setFormChangeEnabled, changeFormItemAfterStopDepend };
};

export default useFormChange;

export { useFormChange };
