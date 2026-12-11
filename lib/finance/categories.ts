export const expenseCategories = [
  { id: "packing", title: "შესაფუთი მასალები" },
  { id: "software", title: "პროგრამული უზრუნველყოფა / ჰოსტინგი" },
  { id: "tax", title: "საგადასახადო / LLC მოსაკრებელი" },
  { id: "contractor", title: "კონტრაქტორის ანაზღაურება (1099)" },
  { id: "other", title: "სხვა" },
] as const

export type ExpenseCategoryId = (typeof expenseCategories)[number]["id"]

export function expenseCategoryTitle(id: string) {
  return expenseCategories.find((item) => item.id === id)?.title ?? ""
}
