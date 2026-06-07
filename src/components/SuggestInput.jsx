import React from "react";

/** Text input with browser autocomplete from previous ticket values. */
export default function SuggestInput({ listKey, suggestions = {}, className = "", ...props }) {
  const options = suggestions[listKey] || [];
  const listId = `suggest-${listKey}`;

  return (
    <>
      <input
        {...props}
        className={className}
        list={options.length > 0 ? listId : undefined}
        autoComplete="off"
      />
      {options.length > 0 && (
        <datalist id={listId}>
          {options.map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
      )}
    </>
  );
}
