import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const useInternalStore = defineStore('internal-store', () => {
  const analysis = ref('');

  const analysisId = ref('');

  const fnlParams = ref({
    pageSize: 10,
    pageNum: 1,
  });

  const curCompany = ref({
    id: null,
    name: null,
  });

  const curYearQuarter = ref({
    year: null,
    quarter: null,
    quarterStr: null,
  });

  const currentStep = ref();

  const isFirstLogin = ref(false);

  const yearQuarterList = ref([]);

  const analysisBody = computed(() => {
    return analysis.value;
  });

  const getId = computed(() => {
    return analysisId.value;
  });

  const getFnlParams = computed(() => {
    return fnlParams.value;
  });

  const getCurCompany = computed(() => {
    return curCompany.value;
  });

  const getCurYearQuarter = computed(() => {
    return curYearQuarter.value;
  });

  const getYearQuarterList = computed(() => {
    return yearQuarterList.value;
  });

  const getIsFirstLogin = computed(() => {
    return isFirstLogin.value;
  });

  const getCurrentStep = computed(() => {
    return currentStep.value;
  });

  function updateAnalysis(an: any) {
    analysis.value = an;
  }

  function updateId(id: any) {
    analysisId.value = id;
  }

  function updateFnlParams(a: any) {
    fnlParams.value = a;
  }

  function updateCurCompany(a: any) {
    curCompany.value = a;
  }

  function updateCurYearQuarter(a: any) {
    curYearQuarter.value = a;
  }

  function updateYearQuarterList(a: any) {
    yearQuarterList.value = a;
  }

  function updateFirstLoginStatus(a: boolean) {
    console.log('--------------------=', a);
    isFirstLogin.value = a;
  }

  function updateCurrentStep(a: any) {
    currentStep.value = a;
  }

  return {
    analysisBody,
    updateAnalysis,
    getId,
    updateId,
    getFnlParams,
    updateFnlParams,
    getCurCompany,
    updateCurCompany,
    getCurYearQuarter,
    updateCurYearQuarter,
    getYearQuarterList,
    updateYearQuarterList,
    getIsFirstLogin,
    updateFirstLoginStatus,
    getCurrentStep,
    updateCurrentStep,
  };
});
