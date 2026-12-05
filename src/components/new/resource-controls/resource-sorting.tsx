"use client";

import {useEffect, useRef, useState, type RefObject} from "react";
import {Reorder, useDragControls, useReducedMotion} from "motion/react";
import {MdAdd, MdArrowDownward, MdArrowUpward, MdDeleteOutline, MdDragIndicator, MdImportExport, MdUndo} from "react-icons/md";
import {Button} from "@/components/ui/button";
import type {EndpointKey} from "@/types/endpoints";
import {Order} from "@/types/sorting";
import type {SortingLayer} from "@/hooks/use-resource-list-query";
import {ControlPopover, ControlSelect} from "./control-popover";
import {sortOptions} from "./fields";
import {SortingFieldSelect} from "./sorting-field-select";

const MAX_SORTING_LAYERS = 5;

type DraftSortingLayer = SortingLayer & {id: string};

function createDraft(layers: SortingLayer[]): DraftSortingLayer[] {
    return layers.map(layer => ({...layer, id: crypto.randomUUID()}));
}

function toSortingLayer({field, order, isDefault}: DraftSortingLayer): SortingLayer {
    return {field, order, isDefault};
}

function SortingRow({layer, index, layers, options, containerRef, onChange, onMove, onRemove}: {
    layer: DraftSortingLayer;
    index: number;
    layers: SortingLayer[];
    options: readonly {field: string; label: string}[];
    containerRef: RefObject<HTMLUListElement | null>;
    onChange: (layer: DraftSortingLayer) => void;
    onMove: (direction: -1 | 1) => void;
    onRemove: () => void;
}) {
    const dragControls = useDragControls();
    const reduceMotion = useReducedMotion();
    const [isDragging, setIsDragging] = useState(false);
    const label = options.find(option => option.field === layer.field)?.label ?? layer.field;
    return (
        <Reorder.Item value={layer} layout="position" dragListener={false} dragControls={dragControls}
            dragConstraints={containerRef} dragElastic={0} dragMomentum={false}
            onDragStart={() => setIsDragging(true)}
            onDragEnd={() => setIsDragging(false)}
            data-dragging={isDragging}
            animate={{
                scale: isDragging && !reduceMotion ? 1.02 : 1,
                boxShadow: "none",
            }}
            transition={{duration: reduceMotion ? 0 : 0.15}}
            className="relative flex w-full items-center gap-2 rounded-lg bg-tertiary-20/0 p-2 backdrop-blur-sm transition-colors duration-150 data-[dragging=true]:bg-tertiary-20/50 motion-reduce:transition-none dark:bg-tertiary-800/0 dark:data-[dragging=true]:bg-tertiary-800/50 [&_[data-slot=select-trigger]]:shadow-none">
            <span onPointerDown={event => {event.preventDefault(); dragControls.start(event);}}
                className="shrink-0 cursor-grab touch-none text-tertiary-600 active:cursor-grabbing dark:text-tertiary-400" aria-hidden="true">
                <MdDragIndicator className="size-5"/>
            </span>
            <span className="w-4 shrink-0 text-center text-xs tabular-nums text-tertiary-600">{index + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
                <SortingFieldSelect label={`Sorting field ${index + 1}`} value={layer.field}
                    onChange={field => onChange({...layer, field})}
                    options={options} usedFields={layers.map(item => item.field)}/>
                <ControlSelect label={`Sorting direction ${index + 1}`} value={layer.order ?? Order.Ascending}
                    className="sm:w-36 sm:shrink-0"
                    onChange={order => onChange({...layer, order: order as Order})}
                    options={[
                        {value: Order.Ascending, label: <span className="flex items-center gap-1"><MdArrowUpward className="size-4"/>Ascending</span>},
                        {value: Order.Descending, label: <span className="flex items-center gap-1"><MdArrowDownward className="size-4"/>Descending</span>},
                    ]}/>
            </div>
            <div className="flex flex-col sm:flex-row">
                <Button type="button" variant="clear" size="sm" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => onMove(-1)}><MdArrowUpward/></Button>
                <Button type="button" variant="clear" size="sm" aria-label={`Move ${label} down`} disabled={index === layers.length - 1} onClick={() => onMove(1)}><MdArrowDownward/></Button>
            </div>
            <Button type="button" variant="destructive-clear" size="sm" aria-label={`Remove ${label} sorting`} onClick={onRemove}>
                <MdDeleteOutline className="size-4"/>
            </Button>
        </Reorder.Item>
    );
}

export function ResourceSorting({endpointKey, layers, onApply}: {
    endpointKey: EndpointKey;
    layers: SortingLayer[];
    onApply: (layers: SortingLayer[]) => void;
}) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState(() => createDraft(layers));
    const containerRef = useRef<HTMLUListElement>(null);
    useEffect(() => setDraft(createDraft(layers)), [layers]);
    const options: {field: string; label: string}[] = [...sortOptions[endpointKey]];
    // Preserve caller-provided sort fields even when they are not offered by the picker.
    for (const layer of layers) {
        if (!options.some(option => option.field === layer.field)) {
            options.push({field: layer.field, label: layer.field.split(".").pop()?.replaceAll("_", " ") ?? layer.field});
        }
    }
    const nextLayer = options.find(option => !draft.some(layer => layer.field === option.field));
    const draftLayers = draft.map(toSortingLayer);
    const changedLayers = draft.filter((layer, index) => (
        layer.field !== layers[index]?.field || layer.order !== layers[index]?.order || layer.isDefault !== layers[index]?.isDefault
    ));
    const unsavedCount = changedLayers.length + Math.max(0, layers.length - draft.length);
    const dirty = unsavedCount > 0;
    const moveLayer = (index: number, direction: -1 | 1) => {
        setDraft(previous => {
            const next = [...previous];
            const target = index + direction;
            if (target < 0 || target >= next.length) return previous;
            [next[index], next[target]] = [next[target], next[index]];
            return next;
        });
    };

    return (
        <ControlPopover
            title="Sorting layers"
            contentClassName="p-2"
            description="Sort from top to bottom. Drag layers or use the arrow buttons to change priority."
            icon={<MdImportExport className="size-5"/>}
            count={layers.length}
            dirty={dirty}
            open={open}
            onOpenChange={setOpen}
            footer={<>
                <Button type="button" variant="destructive-clear" size="sm" disabled={!draft.length} onClick={() => setDraft([])}>
                    <MdDeleteOutline/> Clear sorting
                </Button>
                <div className="ml-auto flex items-center gap-2">
                    <span className="text-base text-tertiary-600 dark:text-tertiary-400" role="status">
                        <strong>{layers.length}</strong> applied
                        {dirty && <> · <strong>{unsavedCount}</strong> unsaved</>}
                    </span>
                    {dirty && <>
                        <Button type="button" variant="clear" size="sm" onClick={() => setDraft(createDraft(layers))}><MdUndo/> Undo</Button>
                        <Button type="button" size="sm" onClick={() => {onApply(draftLayers); setOpen(false);}}>Apply</Button>
                    </>}
                </div>
            </>}
        >
            <Reorder.Group ref={containerRef} axis="y" values={draft} onReorder={setDraft} layoutScroll className="relative">
                {draft.map((layer, index) => (
                    <SortingRow key={layer.id} layer={layer} index={index} layers={draft} options={options} containerRef={containerRef}
                        onChange={next => setDraft(previous => previous.map((item, i) => i === index ? next : item))}
                        onMove={direction => moveLayer(index, direction)}
                        onRemove={() => setDraft(previous => previous.filter((_, i) => i !== index))}/>
                ))}
            </Reorder.Group>
            {!draft.length && <p className="mb-3 text-sm text-tertiary-600">Using the list’s default order.</p>}
            {nextLayer && draft.length < MAX_SORTING_LAYERS && (
                <Button type="button" variant="clear" size="sm" className="mt-3"
                    onClick={() => setDraft(previous => [...previous, {id: crypto.randomUUID(), field: nextLayer.field, order: Order.Ascending}])}>
                    <MdAdd/> Add sorting layer
                </Button>
            )}
        </ControlPopover>
    );
}
