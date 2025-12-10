# License Plate Logistics - Frontend Integration Analysis

## Executive Summary

The system has a fundamental integration gap between the **BusinessSettings component** (which manages dynamic table/column configurations) and the **Operation components** (EntryOperations, AssignmentOperations, LoadingOperations) that display data using those configurations.

### Current State
- ✅ BusinessSettings **creates and saves** dynamic columns to the database via `/api/dynamics/columns/`
- ❌ Operation components **don't fetch** these dynamic columns
- ❌ Operation components **use hardcoded DEFAULT_TABLE_CONFIGS** from `tableDefaults.js`
- ❌ Changes made in BusinessSettings are **invisible** to users in Operation pages

---

## 1. useTableConfig Hook - Current Implementation

**File:** `/frontend/src/hooks/useTableConfig.js`

### Current Behavior:
```javascript
export const useTableConfig = (tableName, defaultColumns) => {
    const [columns, setColumns] = useState(defaultColumns);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const response = await api.get(`table-settings/${tableName}/`);
                if (response.data && response.data.columns && response.data.columns.length > 0) {
                    setColumns(response.data.columns);
                }
            } catch (error) {
                // If 404 or error, use defaults
            } finally {
                setLoading(false);
            }
        };

        if (tableName) {
            fetchConfig();
        } else {
            setLoading(false);
        }
    }, [tableName]);
    
    // ... saveConfig function
};
```

### Issues:
1. **Depends on `/api/table-settings/` endpoint** - This endpoint exists but may not have the right data model
2. **Fallback to hardcoded defaults** - When the API fails or returns no data, it uses the provided `defaultColumns`
3. **No polling/subscription mechanism** - When BusinessSettings updates columns, this hook doesn't know to refresh
4. **Static initial value** - The `defaultColumns` passed in prevents the component from fetching fresh data

---

## 2. Hardcoded Table Configurations

**File:** `/frontend/src/constants/tableDefaults.js`

### Structure:
```javascript
export const DEFAULT_TABLE_CONFIGS = {
    'entry_table': [
        { key: 'plate', label: 'Plaka', visible: true, order: 1 },
        { key: 'company', label: 'Firma', visible: true, order: 2 },
        // ... 13 columns total
    ],
    'assignment_table': [ /* same 13 columns */ ],
    'loading_table': [ /* same 13 columns */ ],
    'plate_report': [ /* same 13 columns */ ],
    'user_report': [ /* 6 columns */ ],
    'daily_report': [ /* same 13 columns */ ],
    'user_table': [ /* 8 columns */ ],
    'role_table': [ /* 4 columns */ ],
};
```

### Problems:
1. **Inconsistent property names** - Uses `key` and `label`, but DynamicColumn model uses `name`, `display_name`, `visible`, `order`
2. **Hardcoded values** - Any new column added in BusinessSettings won't appear here
3. **No dynamic column support** - Missing columns like `button_action`, `field_type`, `data_type` that exist in the backend model

---

## 3. EntryOperations Component Usage

**File:** `/frontend/src/components/EntryOperations.jsx` (Line 12, 27)

### Current Usage:
```javascript
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';
import { useTableConfig } from '../hooks/useTableConfig';

export default function EntryOperations() {
    // ...
    const { columns: configColumns, setColumns, saveConfig } = useTableConfig(
        'entry_table', 
        DEFAULT_TABLE_CONFIGS['entry_table']  // ← HARDCODED DEFAULT
    );
    
    const columns = configColumns.filter(c => c.visible).sort((a, b) => a.order - b.order);
    // ...
}
```

### Problems:
1. **Always passes hardcoded defaults** - useTableConfig will try API first, but the hook gets stuck with these defaults
2. **No refresh trigger** - When BusinessSettings changes data, there's no mechanism to notify EntryOperations
3. **Same issue in AssignmentOperations and LoadingOperations**

---

## 4. Backend API Endpoints

### Available Endpoints:

#### 1. **Table-Settings Endpoint** (config/urls.py)
```
GET/POST   /api/table-settings/
GET/PUT    /api/table-settings/{table_name}/
```
- **Model:** `TableSettings` (from logistics.models)
- **Lookup field:** `table_name`
- **Serializer:** `TableSettingsSerializer`

#### 2. **Dynamics - Tables Endpoint** (dynamics/urls.py)
```
GET/POST   /api/dynamics/tables/
GET        /api/dynamics/tables/{id}/
GET        /api/dynamics/tables/{id}/columns/    ← CUSTOM ACTION
GET        /api/dynamics/tables/{id}/statuses/   ← CUSTOM ACTION
```

#### 3. **Dynamics - Columns Endpoint** (dynamics/urls.py)
```
GET/POST   /api/dynamics/columns/
GET/PUT    /api/dynamics/columns/{id}/
DELETE     /api/dynamics/columns/{id}/
```
- **Model:** `DynamicColumn`
- **Related to:** `DynamicTable` (ForeignKey)
- **Fields:** `name`, `display_name`, `data_type`, `field_type`, `order`, `is_visible`, `is_editable`, `is_searchable`, `is_sortable`, `is_active`, `button_action`, `button_label`, `button_color`, `lookup_table`

---

## 5. Business Settings Component

**File:** `/frontend/src/components/BusinessSettings.jsx`

### Current Workflow:
1. **Fetches DynamicTable objects** from `/api/dynamics/tables/`
2. **For each table, fetches DynamicColumns** from `/api/dynamics/columns/` (filtered by table)
3. **Creates/Updates/Deletes columns** via POST/PUT/DELETE on `/api/dynamics/columns/{id}/`
4. **Does NOT notify other components** of changes

### Data Flow:
```
BusinessSettings (UI) 
  ↓ POST/PUT/DELETE
/api/dynamics/columns/
  ↓ saves to database
DynamicColumn (model)
  ↓ EntryOperations should fetch, but doesn't
Operation Components (stuck with hardcoded defaults)
```

---

## 6. Data Model Mismatch

### Frontend Hardcoded Format (tableDefaults.js):
```javascript
{ key: 'plate', label: 'Plaka', visible: true, order: 1 }
```

### Backend Model Format (DynamicColumn):
```python
{
    id: int,
    table: int,                    # ForeignKey to DynamicTable
    name: str,                     # ← "key" in frontend
    display_name: str,             # ← "label" in frontend
    data_type: str,                # TEXT, INTEGER, FLOAT, DATE, DATETIME, BOOLEAN, STATUS, DROPDOWN, JSON
    field_type: str,               # text, number, date, dropdown, checkbox, button
    is_visible: bool,              # ← "visible" in frontend
    is_editable: bool,             # Not in frontend defaults
    is_searchable: bool,           # Not in frontend defaults
    is_sortable: bool,             # Not in frontend defaults
    order: int,                    # ← Same name but needs to be integer
    lookup_table: int,             # For dropdown fields
    button_action: str,            # For button fields
    button_label: str,             # For button fields
    button_color: str,             # For button fields
    is_active: bool,               # Not in frontend defaults
    created_at: datetime,
    updated_at: datetime,
}
```

---

## 7. The Real API Endpoint

### What the hook should call:

**Option A: Use DynamicTable's custom action** (Better)
```
GET /api/dynamics/tables/{table_id}/columns/
```
Returns: List of DynamicColumn objects filtered by table and is_active=True

**Option B: Filter DynamicColumns manually** (Fallback)
```
GET /api/dynamics/columns/?table={table_id}&is_active=true
```
Returns: All columns for the table

### Sample Response:
```json
[
    {
        "id": 1,
        "table": 1,
        "name": "plate",
        "display_name": "Plaka",
        "data_type": "TEXT",
        "field_type": "text",
        "is_visible": true,
        "is_editable": true,
        "is_searchable": true,
        "is_sortable": true,
        "order": 1,
        "is_active": true,
        "button_action": null,
        "button_label": null,
        "button_color": null,
        "lookup_table": null
    },
    // ... more columns
]
```

---

## 8. Issues Summary

### Issue #1: useTableConfig Hook
- ❌ Calls `/api/table-settings/{tableName}/` but this may not exist or have correct data
- ✅ Should call `/api/dynamics/tables/?name={tableName}` or similar
- ❌ No mechanism to sync with BusinessSettings changes
- ✅ Needs real-time update listener (WebSocket or polling)

### Issue #2: Hardcoded Defaults
- ❌ DEFAULT_TABLE_CONFIGS blocks new columns from appearing
- ❌ Field names don't match backend (key→name, label→display_name)
- ✅ Should fetch from API without hardcoded fallback
- ✅ Need to transform backend format to frontend format

### Issue #3: No Refresh Mechanism
- ❌ When BusinessSettings saves a new column, Operation pages don't know
- ✅ Need event system (Context API, EventEmitter, or WebSocket)
- ✅ Or add a "Refresh" button to force refetch

### Issue #4: Property Name Mismatch
- ❌ Frontend uses `key` but backend uses `name`
- ❌ Frontend uses `label` but backend uses `display_name`
- ❌ Frontend's `visible` vs backend's `is_visible`
- ✅ Need a transformation function to map backend → frontend format

---

## 9. Recommended Solution Architecture

### Step 1: Create a Configuration Service
```javascript
// services/configService.js
export const configService = {
    // Fetch dynamic columns for a table
    getTableColumns: async (tableName) => {
        // Try to fetch from /api/dynamics/tables/ with name filter
        // OR from DynamicTable if we know the ID
        // Transform to frontend format
    },
    
    // Poll for updates every 30 seconds
    subscribeToTableChanges: (tableName, callback) => {
        const interval = setInterval(() => {
            configService.getTableColumns(tableName)
                .then(callback)
                .catch(err => console.error('Failed to refresh:', err));
        }, 30000);
        return () => clearInterval(interval);
    }
};
```

### Step 2: Update useTableConfig Hook
```javascript
export const useTableConfig = (tableName) => {
    // Remove defaultColumns parameter
    const [columns, setColumns] = useState([]);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        const fetchColumns = async () => {
            try {
                const cols = await configService.getTableColumns(tableName);
                setColumns(cols);
            } catch (error) {
                console.error('Failed to load config:', error);
                setColumns([]);
            } finally {
                setLoading(false);
            }
        };
        
        fetchColumns();
        
        // Subscribe to changes
        const unsubscribe = configService.subscribeToTableChanges(
            tableName, 
            setColumns
        );
        
        return unsubscribe;
    }, [tableName]);
    
    return { columns, setColumns, saveConfig, loading };
};
```

### Step 3: Update Operation Components
```javascript
// Remove DEFAULT_TABLE_CONFIGS import
import { useTableConfig } from '../hooks/useTableConfig';

// Change hook call
const { columns: configColumns, setColumns, saveConfig } = useTableConfig('entry_table');
// No more hardcoded defaults!
```

### Step 4: Create Transformation Function
```javascript
// utils/columnTransform.js
export const transformBackendToFrontend = (dynamicColumn) => {
    return {
        key: dynamicColumn.name,
        label: dynamicColumn.display_name,
        visible: dynamicColumn.is_visible,
        order: dynamicColumn.order,
        editable: dynamicColumn.is_editable,
        searchable: dynamicColumn.is_searchable,
        sortable: dynamicColumn.is_sortable,
        fieldType: dynamicColumn.field_type,
        dataType: dynamicColumn.data_type,
        // ... other fields as needed
    };
};

export const transformFrontendToBackend = (frontendColumn) => {
    return {
        name: frontendColumn.key,
        display_name: frontendColumn.label,
        is_visible: frontendColumn.visible,
        order: frontendColumn.order,
        // ... map other fields
    };
};
```

---

## 10. Implementation Checklist

- [ ] Identify the correct API endpoint for fetching DynamicTable data
- [ ] Check if `/api/dynamics/tables/?name=entry_table` works
- [ ] Create `services/configService.js` with column fetching logic
- [ ] Update `hooks/useTableConfig.js` to use configService
- [ ] Create column transformation utilities
- [ ] Update EntryOperations.jsx to remove hardcoded defaults
- [ ] Update AssignmentOperations.jsx
- [ ] Update LoadingOperations.jsx
- [ ] Test column creation in BusinessSettings
- [ ] Verify columns appear in Operation pages
- [ ] Add auto-refresh mechanism (polling or WebSocket)
- [ ] Remove DEFAULT_TABLE_CONFIGS from tableDefaults.js (once all components migrated)

---

## 11. Testing Strategy

1. **Manual Testing:**
   - Create a new column in BusinessSettings for 'entry_table'
   - Refresh the EntryOperations page
   - Verify the new column appears

2. **API Testing:**
   - Call `/api/dynamics/tables/` to get table IDs
   - Call `/api/dynamics/tables/{id}/columns/` to verify endpoint works
   - Compare response format with frontend expectations

3. **Edge Cases:**
   - Deleted columns should not appear
   - Hidden columns should not appear (is_visible=false)
   - Column ordering should match the 'order' field
   - Concurrent updates in BusinessSettings and Operations

---

## 12. Current File Locations

| File | Purpose |
|------|---------|
| `/frontend/src/hooks/useTableConfig.js` | Fetches table configuration |
| `/frontend/src/constants/tableDefaults.js` | Hardcoded table configs (TO BE REMOVED) |
| `/frontend/src/components/EntryOperations.jsx` | Uses hardcoded defaults |
| `/frontend/src/components/AssignmentOperations.jsx` | Uses hardcoded defaults |
| `/frontend/src/components/LoadingOperations.jsx` | Uses hardcoded defaults |
| `/frontend/src/components/BusinessSettings.jsx` | Creates dynamic columns |
| `/backend/config/urls.py` | TableSettingsViewSet endpoint |
| `/backend/config/views.py` | TableSettingsViewSet implementation |
| `/backend/dynamics/urls.py` | DynamicTableViewSet, DynamicColumnViewSet endpoints |
| `/backend/dynamics/views.py` | DynamicTable column fetching |
| `/backend/dynamics/models.py` | DynamicTable, DynamicColumn models |

---

## Conclusion

The system architecture supports dynamic configurations on the backend, but the frontend hasn't been updated to consume this data. The fix requires:

1. **Backend:** Ensure `/api/dynamics/tables/{id}/columns/` endpoint is accessible
2. **Frontend:** Create proper data fetching service that doesn't rely on hardcoded defaults
3. **Integration:** Update all operation components to use the new service
4. **Sync:** Implement a refresh mechanism for real-time updates

This analysis provides the foundation for implementing the integration fix.
