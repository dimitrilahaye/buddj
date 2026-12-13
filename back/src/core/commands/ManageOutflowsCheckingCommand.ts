export default interface ManageOutflowsCheckingCommand {
    monthId: string;
    outflows: {
        id: string;
        isChecked: boolean;
    }[];
}
