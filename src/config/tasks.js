export const TASK_TYPES = {
  vocabulary_content_generation: "content",
  reading_passage_generation: "content",
  multiple_choice_generation: "content",
  fill_in_blank_generation: "content",
  example_sentence_generation: "content",
  sentence_correction: "evaluation",
  writing_feedback: "critical_evaluation",
  essay_feedback: "critical_evaluation",
  academic_feedback: "critical_evaluation",
};

export const CRITICAL_TASKS = new Set([
  "writing_feedback",
  "essay_feedback",
  "academic_feedback",
]);

export const TASK_PROMPT_LIMITS = {
  vocabulary_content_generation: 12000,
  reading_passage_generation: 12000,
  multiple_choice_generation: 8000,
  fill_in_blank_generation: 8000,
  example_sentence_generation: 6000,
  sentence_correction: 4000,
  writing_feedback: 12000,
  essay_feedback: 14000,
  academic_feedback: 16000,
};
