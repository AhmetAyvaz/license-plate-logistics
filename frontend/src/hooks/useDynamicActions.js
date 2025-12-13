import { useState, useEffect } from 'react';
import { dynamicsAPI } from '../services/dynamicsService';

/**
 * Hook to fetch and manage dynamic actions for a table
 * Separates page-level actions from row-level actions
 * 
 * @param {number} tableId - The ID of the table to fetch actions for
 * @returns {object} Object containing {
 *   rowActions: Array of row-level actions (is_row_action: true),
 *   pageActions: Array of page-level actions (is_row_action: false),
 *   loading: Boolean indicating if actions are loading,
 *   error: Error object if action fetch failed
 * }
 */
export const useDynamicActions = (tableId) => {
  const [rowActions, setRowActions] = useState([]);
  const [pageActions, setPageActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!tableId) {
      setRowActions([]);
      setPageActions([]);
      setLoading(false);
      return;
    }

    const fetchActions = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch all actions for this table
        const response = await dynamicsAPI.getActions(tableId);
        const actions = response.data || [];

        // Separate into row and page actions
        const rowActionsFiltered = actions.filter(action => action.is_row_action === true);
        const pageActionsFiltered = actions.filter(action => action.is_row_action === false);

        setRowActions(rowActionsFiltered);
        setPageActions(pageActionsFiltered);
      } catch (err) {
        console.error('Error fetching actions:', err);
        setError(err);
        setRowActions([]);
        setPageActions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchActions();
  }, [tableId]);

  return {
    rowActions,
    pageActions,
    loading,
    error,
  };
};

export default useDynamicActions;
