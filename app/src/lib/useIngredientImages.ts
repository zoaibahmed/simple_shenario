import {editorialDefaults} from '@/data/editorialDefaults';
import {useEditorialContent} from './editorialContent';
export function useIngredientImages(){return useEditorialContent('ingredient-atlas',editorialDefaults['ingredient-atlas']).content.images;}
