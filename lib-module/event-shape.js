/** The `when event` block starts a script. A `LOOP` block has a place for a block above it, so the editor takes that away. */
export const RECEIVER_SHAPE = 'kubohiroyanamedvalues_starts_script';
/** Whether blocks can name the shape from now on. A block that names an unknown one cannot be made. */
export function installReceiverShape(blockly) {
    const extensions = blockly?.Extensions;
    if (typeof extensions?.register !== 'function')
        return false;
    if (!extensions.ALL_ || !(RECEIVER_SHAPE in extensions.ALL_)) {
        extensions.register(RECEIVER_SHAPE, function () {
            this.setPreviousStatement(false);
        });
    }
    return true;
}
